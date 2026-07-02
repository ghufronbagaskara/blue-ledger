"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { api } from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace-shell";

const PolygonMap = dynamic(
  () => import("@/components/polygon-map").then((m) => m.PolygonMap),
  { ssr: false },
);

type Project = {
  id: string;
  name: string;
  status: string;
  activity_type: string | null;
  area_ha: number | null;
};

const ACTIVITIES = ["konservasi", "restorasi", "penanaman"];

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [activity, setActivity] = useState("restorasi");
  const [points, setPoints] = useState<[number, number][]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      setProjects(await api("/projects"));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal memuat");
    }
  }, []);

  useEffect(() => {
    // Fetch projects once on mount; this effect synchronizes with the API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const addPoint = useCallback((p: [number, number]) => setPoints((cur) => [...cur, p]), []);

  async function save() {
    setBusy(true);
    setErr("");
    try {
      const proj = await api("/projects", {
        method: "POST",
        body: JSON.stringify({ name, activity_type: activity }),
      });
      await api(`/projects/${proj.id}/geometry`, {
        method: "PUT",
        body: JSON.stringify({
          geometry: { type: "Polygon", coordinates: [[...points, points[0]]] },
        }),
      });
      setCreating(false);
      setName("");
      setPoints([]);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell role="community">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Proyek Saya</h1>
          <p className="mt-1 text-muted">Daftarkan & kelola lokasi mangrove.</p>
        </div>
        <button
          onClick={() => setCreating((v) => !v)}
          className="rounded-xl bg-gold px-4 py-2 font-medium text-bg hover:bg-gold-600"
        >
          {creating ? "Batal" : "Buat Proyek Baru"}
        </button>
      </div>

      {err && <p className="mt-4 text-sm text-red-400">{err}</p>}

      {creating && (
        <div className="mt-6 grid gap-4 rounded-xl border border-border bg-surface p-5 md:grid-cols-2">
          <div className="space-y-4">
            <input
              className="w-full rounded-xl border border-border bg-surface-2 px-4 py-2.5 outline-none focus:border-cyan"
              placeholder="Nama proyek"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div className="flex gap-2">
              {ACTIVITIES.map((a) => (
                <button
                  key={a}
                  onClick={() => setActivity(a)}
                  className={`rounded-xl border px-3 py-2 text-sm capitalize ${
                    activity === a ? "border-gold text-gold" : "border-border text-muted"
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
            <div className="rounded-xl border border-border bg-surface-2 p-3 text-sm text-muted">
              Klik peta untuk menggambar batas area. Titik:{" "}
              <span className="text-gold">{points.length}</span>
              {points.length > 0 && (
                <button
                  onClick={() => setPoints([])}
                  className="ml-3 text-cyan underline"
                >
                  reset
                </button>
              )}
            </div>
            <button
              disabled={busy || !name || points.length < 3}
              onClick={save}
              className="w-full rounded-xl bg-gold py-3 font-semibold text-bg hover:bg-gold-600 disabled:opacity-50"
            >
              {busy ? "Menyimpan..." : "Simpan Proyek & Hitung Luas"}
            </button>
          </div>
          <PolygonMap points={points} onAddPoint={addPoint} />
        </div>
      )}

      <div className="mt-8 grid gap-3">
        {projects.length === 0 && !creating && (
          <div className="rounded-xl border border-border bg-surface p-8 text-center text-muted">
            Belum ada proyek — yuk daftarkan mangrove pertamamu.
          </div>
        )}
        {projects.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between rounded-xl border border-border bg-surface p-4"
          >
            <div>
              <div className="font-medium">{p.name}</div>
              <div className="text-sm text-muted capitalize">{p.activity_type ?? "—"}</div>
            </div>
            <div className="flex items-center gap-6 text-sm">
              <span className="text-gold">
                {p.area_ha ? `${p.area_ha.toFixed(1)} ha` : "— ha"}
              </span>
              <span className="rounded-lg border border-border px-2 py-1 text-muted">
                {p.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </WorkspaceShell>
  );
}
