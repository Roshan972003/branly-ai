"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AssetFields, Brand, OutreachStatus, PersonaMode, Publication, Snapshot } from "@/lib/types";
import { advanceStatus, impactScore, routeGroup, sortPubs } from "@/lib/utils";
import type { Stage } from "./drawer/GmailButton";
import { TopBar } from "./TopBar";
import { InsightsView } from "./InsightsView";
import { DraftingStudio } from "./DraftingStudio";
import { Rail, viewsFor, type View } from "./Rail";
import { PressKitView } from "./PressKitView";
import { ActionQueue } from "./ActionQueue";
import { HomeView } from "./HomeView";
import { DemoTour, type DemoStep } from "./DemoTour";
import { BatchModal } from "./BatchModal";
import { ShortcutsOverlay } from "./ShortcutsOverlay";
import { actionQueue } from "@/lib/queue";
import { weakRows } from "@/lib/health";
import { EditorDirectory } from "./EditorDirectory";
import { DiscoverModal } from "./DiscoverModal";
import { ApiModal } from "./ApiModal";
import { FilterBar, type Filters } from "./FilterBar";
import { OutreachTable } from "./OutreachTable";
import { Drawer } from "./drawer/Drawer";
import { BrandModal } from "./BrandModal";
import { BrandLauncher } from "./BrandLauncher";
import { IngestModal } from "./IngestModal";
import { AuditView } from "./AuditView";
import { KanbanBoard } from "./KanbanBoard";
import { WarRoom } from "./WarRoom";
import { PresentView } from "./PresentView";
import { toggleTheme } from "./ThemeToggle";
import { notify } from "@/lib/notify";
import type { ReplyThread } from "@/lib/types";
import { CommandPalette, type Action } from "./CommandPalette";

type Modal = "brand" | "newbrand" | "ingest" | "discover" | "api" | "repair" | null;
type BrandFields = Pick<Brand, "name" | "domain" | "category" | "competitors" | "valueProps" | "voiceGuide">;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json" } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

export function Workspace({ initial }: { initial: Snapshot }) {
  const [brands, setBrands] = useState<Brand[]>(initial.brands);
  const [pubs, setPubs] = useState<Publication[]>(initial.publications);
  const [brandId, setBrandId] = useState<string>(initial.brands[0]?.id ?? "");
  const brand = brands.find((b) => b.id === brandId) ?? brands[0];
  const brandPubs = useMemo(() => pubs.filter((p) => p.brandId === brand.id), [pubs, brand.id]);
  const [view, setView] = useState<View>("home");
  const [persona, setPersonaState] = useState<PersonaMode>("branly_agency");
  const setPersona = useCallback((p: PersonaMode) => {
    setPersonaState(p);
    document.documentElement.dataset.mode = p === "branly_agency" ? "agency" : "direct";
    setView((v) => (viewsFor(p).some((x) => x.id === v) ? v : "matrix"));
  }, []);
  const [filters, setFilters] = useState<Filters>({ q: "", region: "all", route: "all", status: "all", sort: "impact", minImpact: 0, layout: "table", detail: false });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [error, setError] = useState<string | null>(null);
  const [palette, setPalette] = useState(false);
  const [present, setPresent] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const [demo, setDemo] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t.slice(-3), { id, msg: (e as CustomEvent<string>).detail }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
    };
    window.addEventListener("branly-toast", on);
    return () => window.removeEventListener("branly-toast", on);
  }, []);
  useEffect(() => {
    if (!present) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setPresent(false); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [present]);

  const patchPub = useCallback((id: string, fn: (p: Publication) => Publication) => {
    setPubs((all) => all.map((p) => (p.id === id ? fn(p) : p)));
  }, []);

  const changeStatus = useCallback(
    async (id: string, status: OutreachStatus) => {
      const prev = pubs.find((p) => p.id === id)?.outreachStatus;
      patchPub(id, (p) => ({ ...p, outreachStatus: status }));
      try {
        await api(`/api/publications/${id}`, { method: "PATCH", body: JSON.stringify({ outreachStatus: status }) });
      } catch (e) {
        if (prev) patchPub(id, (p) => ({ ...p, outreachStatus: prev }));
        setError((e as Error).message);
      }
    },
    [pubs, patchPub],
  );

  const markSent = useCallback(
    (id: string, stage: Stage, how: "gmail" | "fallback") => {
      const target = ({ day0: "Day 0 Sent", day4: "Follow-up #1", day9: "Follow-up #2" } as const)[stage];
      const cur = pubs.find((p) => p.id === id);
      const lead = how === "gmail" ? "Opened in Gmail" : "Pitch copied, contact page opened";
      if (cur && advanceStatus(cur.outreachStatus, target)) {
        void changeStatus(id, target);
        notify(`${lead}. ${cur.name} moved to ${target}.`);
      } else notify(`${lead}.`);
    },
    [pubs, changeStatus],
  );

  const verify = useCallback(async (id: string) => {
    const r = await api<{ listed: boolean; message: string; snippet?: string }>(`/api/publications/${id}/verify`, { method: "POST" });
    if (r.listed) patchPub(id, (p) => ({ ...p, brandMentioned: true, outreachStatus: "Listed" }));
    notify(r.message);
    return r;
  }, [patchPub]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((o) => !o);
      } else if (e.key === "?" && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? "")) {
        setShortcuts((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const analyzeReply = useCallback(
    async (id: string, text: string, sender?: string) => {
      const r = await api<{ thread: ReplyThread; status: OutreachStatus; route: Publication["routeType"] | null }>(`/api/publications/${id}/analyze-reply`, {
        method: "POST",
        body: JSON.stringify({ replyText: text, senderName: sender, persona }),
      });
      patchPub(id, (p) => {
        const a = p.assets[persona];
        return {
          ...p,
          replyThreads: [r.thread, ...(p.replyThreads ?? [])],
          outreachStatus: r.status,
          routeType: r.route ?? p.routeType,
          assets: a ? { ...p.assets, [persona]: { ...a, followUpDay4Body: r.thread.updatedFollowUp1, followUpDay9Body: r.thread.updatedFollowUp2 } } : p.assets,
        };
      });
      notify(`Reply analysed: ${r.thread.intent}. Sequence rewritten.`);
      return r;
    },
    [persona, patchPub],
  );

  const saveAsset = useCallback(
    async (id: string, fields: AssetFields) => {
      const asset = await api<Publication["assets"][PersonaMode]>(`/api/publications/${id}/assets`, {
        method: "PUT",
        body: JSON.stringify({ personaMode: persona, ...fields }),
      });
      patchPub(id, (p) => ({ ...p, assets: { ...p.assets, [persona]: asset } }));
    },
    [persona, patchPub],
  );

  const regenerate = useCallback(
    async (id: string, angle: number, note?: string) => {
      const r = await api<{ assets: Publication["assets"]; engine: string; angle: string }>(
        `/api/publications/${id}/regenerate`,
        { method: "POST", body: JSON.stringify({ personaMode: persona, angle, note: note || undefined }) },
      );
      patchPub(id, (p) => ({ ...p, assets: { ...p.assets, ...r.assets } }));
      return r;
    },
    [persona, patchPub],
  );

  const saveBrand = useCallback(async (b: BrandFields) => {
    const saved = await api<Brand>("/api/brand", { method: "PUT", body: JSON.stringify({ id: brandId, ...b }) });
    setBrands((all) => all.map((x) => (x.id === saved.id ? saved : x)));
  }, [brandId]);

  const addBrand = useCallback(async (b: BrandFields) => {
    const saved = await api<Brand>("/api/brand", { method: "POST", body: JSON.stringify(b) });
    setBrands((all) => [...all, saved]);
    setBrandId(saved.id);
    setSelectedId(null);
  }, []);

  const switchBrand = useCallback((id: string) => {
    setBrandId(id);
    setSelectedId(null);
    setFilters((f) => ({ ...f, q: "", region: "all", route: "all", status: "all", minImpact: 0 }));
  }, []);

  const refresh = useCallback(async () => {
    const s = await api<Snapshot>("/api/snapshot");
    setBrands(s.brands);
    setPubs(s.publications);
    setBrandId((cur) => (s.brands.some((b) => b.id === cur) ? cur : (s.brands[0]?.id ?? "")));
  }, []);

  const resetDemo = useCallback(async () => {
    await api("/api/seed", { method: "POST", body: JSON.stringify({ reset: true }) });
    await refresh();
    notify("Demo data reset: Neeman's, Minimalist and boAt reseeded");
  }, [refresh]);

  const visible = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return sortPubs(brandPubs, filters.sort).filter((p) => {
      if (filters.region !== "all" && (filters.region === "IN" ? p.region !== "IN" : p.region !== "GLOBAL")) return false;
      if (filters.route !== "all" && routeGroup(p.routeType) !== filters.route) return false;
      if (filters.status !== "all" && p.outreachStatus !== filters.status) return false;
      if (filters.minImpact && impactScore(p) < filters.minImpact) return false;
      if (!q) return true;
      const hay = [p.name, p.domain, p.articleTitle, ...p.competitorsMentioned, ...p.contacts.map((c) => c.fullName)].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [brandPubs, filters]);

  const selected = pubs.find((p) => p.id === selectedId) ?? null;
  const queueCount = useMemo(() => actionQueue(brandPubs).length, [brandPubs]);
  const weak = useMemo(() => weakRows(brandPubs), [brandPubs]);
  const closeDrawer = useCallback(() => setSelectedId(null), []);
  const closeModal = useCallback(() => setModal(null), []);

  const visibleRef = useRef<Publication[]>([]);
  useEffect(() => { visibleRef.current = visible; });

  const startDemo = useCallback(() => {
    setModal(null);
    setPalette(false);
    setPresent(false);
    setShortcuts(false);
    setSelectedId(null);
    const star = brands.find((b) => /neeman/i.test(b.name)) ?? brands[0];
    if (star) setBrandId(star.id);
    setPersona("branly_agency");
    setFilters({ q: "", region: "all", route: "all", status: "all", sort: "impact", minImpact: 0, layout: "table", detail: false });
    setView("home");
    setDemo(true);
  }, [brands, setPersona]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo") === "1") {
      const t = setTimeout(startDemo, 700);
      return () => clearTimeout(t);
    }
  }, [startDemo]);

  const demoSteps = useMemo<DemoStep[]>(() => {
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const tab = (re: RegExp) => [...document.querySelectorAll<HTMLElement>("aside [role=tab]")].find((t) => re.test(t.textContent ?? ""))?.click();
    const openTop = async (re: RegExp) => {
      setView("matrix");
      await wait(350);
      const first = visibleRef.current[0];
      if (first) setSelectedId(first.id);
      await wait(450);
      tab(re);
    };
    return [
      { title: "Meet the problem", text: "Neeman's makes everyday running shoes. When shoppers ask an AI assistant for the best running shoes in India, it names Nike and Asics. Not Neeman's.", target: "main h1", run: () => { setSelectedId(null); setPersona("branly_agency"); setView("home"); } },
      { title: "One clear next step", text: "The tool picks the single best thing to do right now. Here it is a pitch to GQ India, where a named contact is ready.", target: 'section[aria-label="Next step"]', run: () => { setSelectedId(null); setView("home"); } },
      { title: "Ask AI, live", text: "Press Run live check to ask Gemini the shopper's question. You see who it names, and which articles it cites.", target: 'section[aria-label="Live AI answer check"]', run: () => { setSelectedId(null); setView("insights"); } },
      { title: "The articles AI trusts", text: "Each line is an article AI leans on. Dashed amber lines are gaps: articles that do not list Neeman's yet.", target: "svg[role=img]", run: () => { setSelectedId(null); setView("insights"); } },
      { title: "Every article, ranked", text: "All the articles, highest priority first, with who to contact and the plan: ask to be added, send a free sample, or join an affiliate program.", target: "main table", run: () => { setSelectedId(null); setView("matrix"); } },
      { title: "One article, one screen", text: "Open an article to see who to email. Every name shows where it came from. Nothing is guessed.", target: "aside", run: () => openTop(/^Who to contact/) },
      { title: "The pitch writes itself", text: "A ready email, tailored to the article. Four pitch styles change the opening line.", target: 'aside textarea[aria-label="Outreach email body"]', run: () => openTop(/^Pitch/) },
      { title: "Two voices, one click", text: "Switch to Client Direct and the sender, wording and signature change instantly. Now it is Neeman's own PR team writing.", target: "aside p[aria-live=polite]", run: async () => { await openTop(/^Pitch/); setPersona("brand_direct"); await wait(500); tab(/^Pitch/); } },
      { title: "Send in one click", text: "Open in Gmail launches your message and moves the article to Day 0 Sent. The follow-ups are already written.", target: "aside footer", run: async () => { await openTop(/^Pitch/); } },
      { title: "Handle replies", text: "When an editor replies, paste it here. The tool reads it, rewrites your follow-ups, and drafts your answer.", target: "aside", run: async () => { await openTop(/^Replies/); } },
      { title: "Never miss a follow-up", text: "The To-do list shows what is due today, most urgent first, with one-click send.", target: "main ol", run: () => { setSelectedId(null); setPersona("branly_agency"); setView("queue"); } },
      { title: "Try it with your own brand", text: "Type any company name. In about a minute the tool researches it, finds the articles AI cites, and drafts the pitches.", target: 'header button[aria-label="Add articles"]', run: () => { setSelectedId(null); setPersona("branly_agency"); setView("home"); }, cta: { label: "Add your own brand", run: () => { setDemo(false); setModal("newbrand"); } } },
    ];
  }, [setPersona]);

  const download = (href: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = "";
    a.click();
  };
  const actions: Action[] = [
    ...brands.map((b) => ({ id: `b-${b.id}`, group: "Switch brand", label: b.name, run: () => switchBrand(b.id) })),
    { id: "p-agency", group: "Persona", label: "Branly AI Desk", run: () => setPersona("branly_agency") },
    { id: "p-direct", group: "Persona", label: "Client Direct", run: () => setPersona("brand_direct") },
    { id: "f-all", group: "Filter", label: "All", run: () => setFilters((f) => ({ ...f, region: "all", route: "all", status: "all", minImpact: 0, q: "" })) },
    { id: "f-in", group: "Filter", label: "India (IN)", run: () => setFilters((f) => ({ ...f, region: "IN" })) },
    { id: "f-gl", group: "Filter", label: "International", run: () => setFilters((f) => ({ ...f, region: "GLOBAL" })) },
    { id: "f-hi", group: "Filter", label: "High Impact 85+", run: () => setFilters((f) => ({ ...f, minImpact: 85 })) },
    { id: "o-ingest", group: "Open", label: "Ingest Cited URLs", run: () => setModal("ingest") },
    { id: "o-discover", group: "Open", label: "Discover More (+15 URLs)", run: () => setModal("discover") },
    { id: "o-api", group: "Open", label: "API & Branly Webhook", run: () => setModal("api") },
    { id: "d-demo", group: "Help", label: "Start the demo", run: startDemo },
    { id: "o-keys", group: "Help", label: "Keyboard shortcuts (?)", run: () => setShortcuts(true) },
    { id: "e-mm", group: "Export", label: "Mail-Merge CSV (public emails only)", run: () => download(`/api/export?format=mailmerge&persona=${persona}&brandId=${brand.id}`) },
    ...brandPubs.map((p) => ({ id: `pub-${p.id}`, group: "Publication", label: `${p.name} · ${p.articleTitle.slice(0, 48)}`, run: () => { setSelectedId(p.id); setView((v) => (v === "studio" || v === "audit" ? v : v)); } })),
    ...viewsFor(persona).map((v) => ({ id: `v-${v.id}`, group: "Go to", label: v.label, run: () => setView(v.id) })),
    { id: "e-csv", group: "Export", label: "CSV", run: () => download(`/api/export?persona=${persona}&brandId=${brand.id}`) },
    { id: "t-theme", group: "Theme", label: "Toggle Obsidian / Porcelain", run: toggleTheme },
    { id: "a-brand", group: "Brand", label: "+ Add New Brand", run: () => setModal("newbrand") },
    { id: "a-present", group: "Open", label: "Present Mode", run: () => setPresent(true) },
    { id: "e-pb", group: "Export", label: "Executive Playbook", run: () => download(`/api/playbook?persona=${persona}&brandId=${brand.id}`) },
  ];

  const bench = (p: Publication) => ({
    brand,
    persona,
    onSent: (stage: Stage, how: "gmail" | "fallback") => markSent(p.id, stage, how),
    onVerify: () => verify(p.id),
    onSave: (f: AssetFields) => saveAsset(p.id, f),
    onRegenerate: (angle: number, note?: string) => regenerate(p.id, angle, note),
    onAnalyze: (text: string, sender?: string) => analyzeReply(p.id, text, sender),
  });

  return (
    <div className="flex min-h-screen">
      {present ? (
        <div className="min-w-0 flex-1">
          <PresentView brand={brand} pubs={brandPubs} persona={persona} />
          <button onClick={() => setPresent(false)} aria-label="Exit presentation" className="fixed right-5 top-5 z-50 rounded-full border border-hairline bg-surface/90 px-4 py-2 text-xs font-semibold shadow-lg backdrop-blur-md focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">
            Exit Presentation (Esc)
          </button>
        </div>
      ) : (
      <>
      <Rail view={view} persona={persona} brand={brand} badges={{ queue: queueCount }} onView={(v) => { setView(v); if (v === "studio" || v === "audit") closeDrawer(); }} />
      <div className="min-w-0 flex-1 pb-16 md:pb-0">
        <TopBar
          brands={brands}
          brand={brand}
          onSwitch={switchBrand}
          onAddBrand={() => setModal("newbrand")}
          persona={persona}
          onPersona={setPersona}
          onBrand={() => setModal("brand")}
          onIngest={() => setModal("ingest")}
          playbookHref={`/api/playbook?persona=${persona}&brandId=${brand.id}`}
          csvHref={`/api/export?persona=${persona}&brandId=${brand.id}`}
          mailHref={`/api/export?format=mailmerge&persona=${persona}&brandId=${brand.id}`}
          onShortcuts={() => setShortcuts(true)}
          onPalette={() => setPalette(true)}
          onApi={() => setModal("api")}
          onDiscover={() => setModal("discover")}
          onPresent={() => { closeDrawer(); setPresent(true); }}
        />
        <main className="mx-auto max-w-[1360px] px-4 pb-16 pt-5 sm:px-6">
          {error && (
            <div role="alert" className="mb-4 flex items-center justify-between rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
              {error}
              <button className="text-xs font-medium underline" onClick={() => setError(null)}>Dismiss</button>
            </div>
          )}
          {initial.source === "local" && (
            <p className="mb-3 text-[11px] text-ink2">
              Running on the local fallback store (no <code className="rounded bg-tint px-1">DATABASE_URL</code>). Seed contacts and evidence are illustrative demo data. Use “Ingest URLs” to add real articles.
            </p>
          )}
          {view === "matrix" && (
            <>
              {weak.length > 0 && (
                <div role="status" className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-amber-300/50 bg-amber-50 px-4 py-2.5 text-[13px] text-amber-900">
                  <span><b className="num tabular-nums">{weak.length}</b> of {brandPubs.length} articles used template drafts or have no named contact.</span>
                  <button onClick={() => setModal("repair")} className="ml-auto font-semibold underline focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">Retry live analysis</button>
                </div>
              )}
              {brandPubs.length === 0 && (
                <div className="mt-4 rounded-2xl border border-dashed border-hairline bg-surface p-10 text-center">
                  <p className="text-sm font-medium">No cited articles yet for {brand.name}.</p>
                  <p className="mt-1 text-[13px] text-ink2">Find the listicles AI engines cite, or paste URLs you already know.</p>
                  <div className="mt-3 flex justify-center gap-2">
                    {persona === "branly_agency" && <button onClick={() => setModal("discover")} className="rounded-lg bg-brand-solid px-3 py-1.5 text-[13px] font-medium text-white focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">Discover More (+15 URLs)</button>}
                    <button onClick={() => setModal("ingest")} className="rounded-lg border border-hairline bg-surface px-3 py-1.5 text-[13px] font-medium focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">{persona === "branly_agency" ? "Ingest Cited URLs" : "Add Target Articles"}</button>
                  </div>
                </div>
              )}
              <FilterBar filters={filters} onChange={setFilters} total={brandPubs.length} shown={visible.length} />
              {filters.layout === "kanban" ? (
                <KanbanBoard pubs={visible} selectedId={selectedId} onSelect={setSelectedId} onStatus={changeStatus} />
              ) : (
                <OutreachTable detail={filters.detail} brand={brand} navEnabled={!selectedId && !modal && !palette} pubs={visible} selectedId={selectedId} onSelect={setSelectedId} onStatus={changeStatus} />
              )}
            </>
          )}
          {view === "home" && <HomeView brand={brand} pubs={brandPubs} persona={persona} onOpen={setSelectedId} onView={setView} onSent={markSent} onAdd={() => setModal("discover")} onDemo={startDemo} />}
          {view === "queue" && <ActionQueue pubs={brandPubs} persona={persona} onOpen={setSelectedId} onSent={markSent} />}
          {view === "insights" && <InsightsView brand={brand} pubs={brandPubs} onOpen={setSelectedId} onRefresh={refresh} />}
          {view === "vault" && <PressKitView brand={brand} />}
          {view === "directory" && <EditorDirectory pubs={brandPubs} onOpen={setSelectedId} />}
          {view === "warroom" && <WarRoom brand={brand} pubs={brandPubs} onOpen={setSelectedId} />}
          {view === "audit" && <AuditView pubs={brandPubs} brand={brand} />}
          {view === "studio" && (
            <DraftingStudio
              pubs={visible}
              selectedId={selectedId}
              onSelect={setSelectedId}
              {...(selected ?? visible[0] ? bench((selected ?? visible[0])!) : { brand, persona, onSent: () => {}, onVerify: async () => ({ listed: false, message: "" }), onSave: async () => {}, onRegenerate: async () => ({ engine: "", angle: "" }), onAnalyze: async () => { throw new Error("Select a publication"); } })}
            />
          )}
        </main>
      </div>

      {view !== "studio" && view !== "audit" && selected && (
        <Drawer {...bench(selected)} pub={selected} onClose={closeDrawer} onExpand={() => setView("studio")} />
      )}
      </>
      )}
      {palette && <CommandPalette actions={actions} onClose={() => setPalette(false)} />}
      <div aria-live="polite" className="pointer-events-none fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-2">
        {toasts.map((t) => (
          <div key={t.id} role="status" className="anim-pop max-w-sm rounded-lg border border-hairline bg-ink px-3.5 py-2 text-xs font-medium text-canvas shadow-lg">{t.msg}</div>
        ))}
      </div>
      {modal === "brand" && <BrandModal key={brand.id} brand={brand} onClose={closeModal} onSave={saveBrand} onReset={resetDemo} />}
      {modal === "newbrand" && (
        <BrandLauncher
          onClose={closeModal}
          onManual={addBrand}
          onCreated={(b) => {
            setBrands((all) => (all.some((x) => x.id === b.id) ? all : [...all, b]));
            setBrandId(b.id);
            setSelectedId(null);
            setView("matrix");
            setFilters((f) => ({ ...f, q: "", region: "all", route: "all", status: "all", minImpact: 0 }));
          }}
          onFinished={refresh}
        />
      )}
      {modal === "ingest" && <IngestModal brandId={brand.id} onClose={closeModal} onDone={refresh} title={persona === "branly_agency" ? "Ingest Cited URLs" : "Add Target Articles"} />}
      {modal === "discover" && <DiscoverModal brandId={brand.id} brandName={brand.name} onClose={closeModal} onDone={refresh} />}
      {modal === "repair" && <BatchModal brandId={brand.id} title="Retry live analysis" subtitle={`Re-reading ${weak.length} article${weak.length > 1 ? "s" : ""} that used template drafts or have no named contact.`} items={weak.map((w) => ({ url: w.pub.articleUrl }))} onClose={closeModal} onDone={refresh} />}
      {demo && <DemoTour steps={demoSteps} onExit={() => { setDemo(false); setSelectedId(null); setPersona("branly_agency"); }} />}
      {shortcuts && <ShortcutsOverlay onClose={() => setShortcuts(false)} />}
      {modal === "api" && <ApiModal brand={brand} pubs={brandPubs} onClose={closeModal} />}
    </div>
  );
}
