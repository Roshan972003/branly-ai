"use client";

import { useCallback, useMemo, useState } from "react";
import type { AssetFields, Brand, OutreachStatus, PersonaMode, Publication, Snapshot } from "@/lib/types";
import { routeGroup } from "@/lib/utils";
import { TopBar } from "./TopBar";
import { KpiStrip } from "./KpiStrip";
import { FilterBar, type Filters } from "./FilterBar";
import { OutreachTable } from "./OutreachTable";
import { Drawer } from "./drawer/Drawer";
import { BrandModal } from "./BrandModal";
import { IngestModal } from "./IngestModal";
import { AuditModal } from "./AuditModal";

type Modal = "brand" | "ingest" | "audit" | null;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json" } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

export function Workspace({ initial }: { initial: Snapshot }) {
  const [brand, setBrand] = useState<Brand>(initial.brand);
  const [pubs, setPubs] = useState<Publication[]>(initial.publications);
  const [persona, setPersona] = useState<PersonaMode>("branly_agency");
  const [filters, setFilters] = useState<Filters>({ q: "", region: "all", route: "all", status: "all" });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [error, setError] = useState<string | null>(null);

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

  const saveBrand = useCallback(async (b: Pick<Brand, "name" | "domain" | "category" | "competitors" | "valueProps" | "voiceGuide">) => {
    setBrand(await api<Brand>("/api/brand", { method: "PUT", body: JSON.stringify(b) }));
  }, []);

  const refresh = useCallback(async () => {
    const s = await api<Snapshot>("/api/snapshot");
    setBrand(s.brand);
    setPubs(s.publications);
  }, []);

  const resetDemo = useCallback(async () => {
    await api("/api/seed", { method: "POST", body: JSON.stringify({ reset: true }) });
    await refresh();
  }, [refresh]);

  const visible = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return pubs.filter((p) => {
      if (filters.region !== "all" && (filters.region === "IN" ? p.region !== "IN" : p.region !== "GLOBAL")) return false;
      if (filters.route !== "all" && routeGroup(p.routeType) !== filters.route) return false;
      if (filters.status !== "all" && p.outreachStatus !== filters.status) return false;
      if (!q) return true;
      const hay = [p.name, p.domain, p.articleTitle, ...p.competitorsMentioned, ...p.contacts.map((c) => c.fullName)].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [pubs, filters]);

  const selected = pubs.find((p) => p.id === selectedId) ?? null;
  const closeDrawer = useCallback(() => setSelectedId(null), []);
  const closeModal = useCallback(() => setModal(null), []);

  return (
    <div className="min-h-screen">
      <TopBar
        brand={brand}
        persona={persona}
        onPersona={setPersona}
        onBrand={() => setModal("brand")}
        onIngest={() => setModal("ingest")}
        onAudit={() => setModal("audit")}
        exportHref={`/api/export?persona=${persona}`}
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
        <KpiStrip brand={brand} pubs={pubs} persona={persona} />
        <FilterBar filters={filters} onChange={setFilters} total={pubs.length} shown={visible.length} />
        <OutreachTable pubs={visible} selectedId={selectedId} onSelect={setSelectedId} onStatus={changeStatus} />
      </main>

      {selected && (
        <Drawer
          pub={selected}
          brand={brand}
          persona={persona}
          onClose={closeDrawer}
          onSave={(f) => saveAsset(selected.id, f)}
          onRegenerate={(angle, note) => regenerate(selected.id, angle, note)}
        />
      )}
      {modal === "brand" && <BrandModal brand={brand} onClose={closeModal} onSave={saveBrand} onReset={resetDemo} />}
      {modal === "ingest" && <IngestModal brandId={brand.id} onClose={closeModal} onDone={refresh} />}
      {modal === "audit" && <AuditModal pubs={pubs} brand={brand} onClose={closeModal} />}
    </div>
  );
}
