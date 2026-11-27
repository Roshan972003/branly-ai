"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { AssetFields, Brand, OutreachStatus, PersonaMode, Publication, Snapshot } from "@/lib/types";
import { advanceStatus, impactScore, routeGroup, sortPubs } from "@/lib/utils";
import type { Stage } from "./drawer/GmailButton";
import { TopBar } from "./TopBar";
import { KpiStrip } from "./KpiStrip";
import { VisibilityPanel } from "./VisibilityPanel";
import { FilterBar, type Filters } from "./FilterBar";
import { OutreachTable } from "./OutreachTable";
import { Drawer } from "./drawer/Drawer";
import { BrandModal } from "./BrandModal";
import { IngestModal } from "./IngestModal";
import { AuditModal } from "./AuditModal";
import { CommandPalette, type Action } from "./CommandPalette";

type Modal = "brand" | "newbrand" | "ingest" | "audit" | null;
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
  const [persona, setPersona] = useState<PersonaMode>("branly_agency");
  const [filters, setFilters] = useState<Filters>({ q: "", region: "all", route: "all", status: "all", sort: "impact", minImpact: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [error, setError] = useState<string | null>(null);
  const [palette, setPalette] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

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
        setToast(`${lead}. ${cur.name} moved to ${target}.`);
      } else setToast(`${lead}.`);
    },
    [pubs, changeStatus],
  );

  const verify = useCallback(async (id: string) => {
    const r = await api<{ listed: boolean; message: string; snippet?: string }>(`/api/publications/${id}/verify`, { method: "POST" });
    if (r.listed) patchPub(id, (p) => ({ ...p, brandMentioned: true, outreachStatus: "Listed" }));
    return r;
  }, [patchPub]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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
  const closeDrawer = useCallback(() => setSelectedId(null), []);
  const closeModal = useCallback(() => setModal(null), []);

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
    { id: "o-audit", group: "Open", label: "Accuracy Audit", run: () => setModal("audit") },
    { id: "e-csv", group: "Export", label: "CSV", run: () => download(`/api/export?persona=${persona}&brandId=${brand.id}`) },
    { id: "e-pb", group: "Export", label: "Campaign Playbook", run: () => download(`/api/playbook?persona=${persona}&brandId=${brand.id}`) },
  ];

  return (
    <div className="min-h-screen">
      <TopBar
        brands={brands}
        brand={brand}
        onSwitch={switchBrand}
        onAddBrand={() => setModal("newbrand")}
        persona={persona}
        onPersona={setPersona}
        onBrand={() => setModal("brand")}
        onIngest={() => setModal("ingest")}
        onAudit={() => setModal("audit")}
        exportHref={`/api/export?persona=${persona}&brandId=${brand.id}`}
        playbookHref={`/api/playbook?persona=${persona}&brandId=${brand.id}`}
        onPalette={() => setPalette(true)}
      />
      <main className="mx-auto max-w-[1360px] px-4 pb-16 pt-5 sm:px-6">
        {error && (
          <div role="alert" className="mb-4 flex items-center justify-between rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
            {error}
            <button className="text-xs font-medium underline" onClick={() => setError(null)}>
              Dismiss
            </button>
          </div>
        )}
        {initial.source === "local" && (
          <p className="mb-3 text-[11px] text-ink2">
            Running on the local fallback store (no <code className="rounded bg-black/[0.05] px-1">DATABASE_URL</code>). Seed contacts and evidence are illustrative demo data. Use “Ingest Cited URLs” to add real articles.
          </p>
        )}
        <VisibilityPanel brand={brand} pubs={brandPubs} />
        <KpiStrip brand={brand} pubs={brandPubs} persona={persona} />
        <FilterBar filters={filters} onChange={setFilters} total={brandPubs.length} shown={visible.length} />
        <OutreachTable navEnabled={!selectedId && !modal && !palette} pubs={visible} selectedId={selectedId} onSelect={setSelectedId} onStatus={changeStatus} />
      </main>

      {selected && (
        <Drawer
          pub={selected}
          brand={brand}
          persona={persona}
          onClose={closeDrawer}
          onSent={(stage, how) => markSent(selected.id, stage, how)}
          onVerify={() => verify(selected.id)}
          onSave={(f) => saveAsset(selected.id, f)}
          onRegenerate={(angle, note) => regenerate(selected.id, angle, note)}
        />
      )}
      {palette && <CommandPalette actions={actions} onClose={() => setPalette(false)} />}
      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-ink px-3.5 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
      {modal === "brand" && <BrandModal key={brand.id} brand={brand} onClose={closeModal} onSave={saveBrand} onReset={resetDemo} />}
      {modal === "newbrand" && (
        <BrandModal
          isNew
          brand={{ id: "", name: "", domain: "", category: "", competitors: [], valueProps: [], voiceGuide: "", createdAt: "" }}
          onClose={closeModal}
          onSave={addBrand}
        />
      )}
      {modal === "ingest" && <IngestModal brandId={brand.id} onClose={closeModal} onDone={refresh} />}
      {modal === "audit" && <AuditModal pubs={brandPubs} brand={brand} onClose={closeModal} />}
    </div>
  );
}
