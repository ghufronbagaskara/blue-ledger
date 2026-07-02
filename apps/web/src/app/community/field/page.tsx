"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { EmptyState, ErrorState, Skeleton } from "@/components/states";
import { api } from "@/lib/api";

type Project = { id: string; name: string; status: string; area_ha: number | null };
type Evidence = {
  id: string;
  type: string;
  url: string;
  gps: { coordinates: [number, number] } | null;
  captured_at: string | null;
};

const TYPE_OPTIONS = [
  ["photo", "Foto lapangan"],
  ["transect", "Transek"],
  ["seedling_plot", "Plot bibit"],
  ["incident", "Insiden"],
] as const;

const SAMPLE_URLS = [
  "/img/s-a67a57a8a1.png",
  "/img/s-6278345c5c.png",
  "/img/s-fd3d4c30a5.png",
  "/img/s-446f85879b.png",
];

const num = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 5 });
const when = (s: string | null) => (s ? s.slice(0, 16).replace("T", " ") : "baru saja");

export default function FieldAppPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [pid, setPid] = useState("");
  const [items, setItems] = useState<Evidence[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [type, setType] = useState<(typeof TYPE_OPTIONS)[number][0]>("photo");
  const [url, setUrl] = useState(SAMPLE_URLS[0]);
  const [lng, setLng] = useState("115.218");
  const [lat, setLat] = useState("-8.793");

  useEffect(() => {
    api("/projects")
      .then((rows: Project[]) => {
        setProjects(rows);
        setPid(rows[0]?.id ?? "");
      })
      .catch((e) => setErr(e instanceof Error ? e.message : "Gagal memuat proyek"))
      .finally(() => setLoading(false));
  }, []);

  const loadEvidence = useCallback(async (id: string) => {
    if (!id) return;
    setBusy("load");
    setErr("");
    try {
      setItems(await api(`/projects/${id}/evidence`));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal memuat bukti lapangan");
    } finally {
      setBusy("");
    }
  }, []);

  useEffect(() => {
    if (pid) {
      // Synchronize evidence list when the selected project changes.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadEvidence(pid);
    }
  }, [pid, loadEvidence]);

  const project = useMemo(() => projects.find((p) => p.id === pid), [pid, projects]);

  function useGps() {
    setMsg("");
    setErr("");
    if (!navigator.geolocation) {
      setErr("Browser tidak mendukung geolocation.");
      return;
    }
    setBusy("gps");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLng(String(Number(pos.coords.longitude.toFixed(6))));
        setLat(String(Number(pos.coords.latitude.toFixed(6))));
        setMsg(`GPS terbaca akurasi +/- ${Math.round(pos.coords.accuracy)} m.`);
        setBusy("");
      },
      () => {
        setErr("Gagal membaca GPS. Isi koordinat manual.");
        setBusy("");
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!pid) return;
    setBusy("save");
    setErr("");
    setMsg("");
    try {
      await api(`/projects/${pid}/evidence`, {
        method: "POST",
        body: JSON.stringify({
          type,
          url,
          lng: Number(lng),
          lat: Number(lat),
          captured_at: new Date().toISOString(),
          exif: { source: "community-field-app" },
        }),
      });
      setMsg("Bukti lapangan tersimpan dan tersedia untuk verifier.");
      await loadEvidence(pid);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal menyimpan bukti");
    } finally {
      setBusy("");
    }
  }

  return (
    <WorkspaceShell role="community">
      <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan">
            <Icon name="add_a_photo" className="text-[16px]" /> Ground-truth
          </p>
          <h1 className="font-headline text-3xl font-bold text-on-surface">Field App</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-on-surface-variant">
            Catat foto ber-GPS dari lapangan untuk memperkuat komparasi satelit vs bukti komunitas
            di console verifier.
          </p>
        </div>
        <select
          value={pid}
          onChange={(e) => setPid(e.target.value)}
          className="min-h-11 rounded-xl border border-outline-variant bg-surface-container px-4 py-2.5 text-sm text-on-surface outline-none transition-colors focus:border-primary"
          aria-label="Pilih proyek"
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id} className="bg-surface">
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <Skeleton className="h-[430px]" />
          <Skeleton className="h-[430px]" />
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon="forest"
          title="Belum ada proyek"
          hint="Buat proyek dan polygon dulu sebelum mengumpulkan bukti lapangan."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <form onSubmit={submit} className="rounded-2xl border border-outline-variant bg-surface-container-high p-5">
            <div className="mb-5">
              <h2 className="font-headline text-lg font-semibold text-on-surface">Tambah Bukti</h2>
              <p className="mt-1 text-xs text-on-surface-variant">
                {project?.name} {project?.area_ha ? `- ${project.area_ha.toFixed(1)} ha` : ""}
              </p>
            </div>

            <div className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-sm text-on-surface-variant">Jenis bukti</span>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as typeof type)}
                  className="min-h-11 w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-on-surface outline-none focus:border-primary"
                >
                  {TYPE_OPTIONS.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-sm text-on-surface-variant">URL foto</span>
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-on-surface outline-none focus:border-primary"
                  aria-describedby="field-url-help"
                />
                <span id="field-url-help" className="mt-1 block text-xs text-on-surface-variant">
                  Demo memakai asset lokal; storage file bisa ditambahkan setelah flow valid.
                </span>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-sm text-on-surface-variant">Longitude</span>
                  <input
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    inputMode="decimal"
                    className="min-h-11 w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-on-surface outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm text-on-surface-variant">Latitude</span>
                  <input
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    inputMode="decimal"
                    className="min-h-11 w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-on-surface outline-none focus:border-primary"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={useGps}
                  disabled={!!busy}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface-variant transition-colors hover:border-cyan hover:text-cyan disabled:opacity-50"
                >
                  <Icon name={busy === "gps" ? "hourglass_empty" : "my_location"} className="text-[18px]" />
                  Pakai GPS
                </button>
                <button
                  type="submit"
                  disabled={!!busy || !url || !lng || !lat}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-bold text-on-primary transition-colors hover:bg-primary-fixed disabled:opacity-50"
                >
                  <Icon name="save" className="text-[18px]" />
                  Simpan
                </button>
              </div>

              {msg && <p role="status" className="rounded-lg border border-cyan/20 bg-cyan/10 px-3 py-2 text-xs text-cyan">{msg}</p>}
              {err && <p role="alert" className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{err}</p>}
            </div>
          </form>

          <section className="rounded-2xl border border-outline-variant bg-surface-container-high p-5" aria-busy={busy === "load"}>
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-headline text-lg font-semibold text-on-surface">Bukti Terkumpul</h2>
                <p className="mt-1 text-xs text-on-surface-variant">
                  Dipakai verifier untuk rekonsiliasi satelit dan observasi lapangan.
                </p>
              </div>
              <button
                onClick={() => loadEvidence(pid)}
                disabled={!!busy}
                className="flex min-h-11 items-center gap-2 rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface-variant hover:border-primary hover:text-primary disabled:opacity-50"
              >
                <Icon name="refresh" className="text-[18px]" /> Muat
              </button>
            </div>

            {err && items.length === 0 ? (
              <ErrorState message={err} onRetry={() => loadEvidence(pid)} />
            ) : items.length === 0 ? (
              <EmptyState
                icon="photo_camera"
                title="Belum ada bukti"
                hint="Tambah minimal satu foto lapangan agar verifier compare tidak kosong."
              />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {items.map((item) => {
                  const coords = item.gps?.coordinates;
                  return (
                    <article key={item.id} className="overflow-hidden rounded-xl border border-outline-variant bg-surface">
                      <div className="aspect-[4/3] bg-surface-container">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={item.url} alt={`Bukti ${item.type}`} className="h-full w-full object-cover" />
                      </div>
                      <div className="space-y-2 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full border border-cyan/20 bg-cyan/10 px-2.5 py-0.5 text-xs font-medium capitalize text-cyan">
                            {item.type.replaceAll("_", " ")}
                          </span>
                          <span className="text-xs text-on-surface-variant">{when(item.captured_at)}</span>
                        </div>
                        <p className="flex items-center gap-2 font-mono text-xs text-on-surface-variant">
                          <Icon name="location_on" className="text-[14px] text-primary" />
                          {coords ? `${num(coords[1])}, ${num(coords[0])}` : "tanpa GPS"}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </WorkspaceShell>
  );
}
