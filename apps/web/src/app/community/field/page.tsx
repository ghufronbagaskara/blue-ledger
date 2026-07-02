"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { WorkspaceShell } from "@/components/workspace-shell";
import { Icon } from "@/components/icon";
import { EmptyState, ErrorState, Skeleton } from "@/components/states";
import { BASE, api, apiForm } from "@/lib/api";

type Project = { id: string; name: string; status: string; area_ha: number | null };
type Evidence = {
  id: string;
  type: string;
  url: string;
  gps: { coordinates: [number, number] } | null;
  captured_at: string | null;
};
type PendingEvidence = {
  local_id: string;
  project_id: string;
  project_name: string;
  type: string;
  url: string;
  lng: number;
  lat: number;
  captured_at: string;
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
const QUEUE_KEY = "blueledger_field_queue_v1";

const num = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 5 });
const when = (s: string | null) => (s ? s.slice(0, 16).replace("T", " ") : "baru saja");
const srcOf = (url: string) => (url.startsWith("/uploads/") ? `${BASE}${url}` : url);

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function readQueue(): PendingEvidence[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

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
  const [file, setFile] = useState<File | null>(null);
  const [lng, setLng] = useState("115.218");
  const [lat, setLat] = useState("-8.793");
  const [pendingQueue, setPendingQueue] = useState<PendingEvidence[]>(readQueue);
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );

  function writeQueue(next: PendingEvidence[]) {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
    setPendingQueue(next);
  }

  const refreshQueue = useCallback(() => setPendingQueue(readQueue()), []);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    window.addEventListener("storage", refreshQueue);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      window.removeEventListener("storage", refreshQueue);
    };
  }, [refreshQueue]);

  useEffect(() => {
    if (online && pendingQueue.length) {
      syncPending();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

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
    const payload = {
      type,
      url,
      lng: Number(lng),
      lat: Number(lat),
      captured_at: new Date().toISOString(),
    };
    const localItem: PendingEvidence = {
      local_id: crypto.randomUUID(),
      project_id: pid,
      project_name: project?.name ?? "Proyek",
      ...payload,
    };
    try {
      if (!navigator.onLine) throw new Error("offline");
      if (file) {
        const form = new FormData();
        form.set("type", type);
        form.set("lng", String(payload.lng));
        form.set("lat", String(payload.lat));
        form.set("captured_at", payload.captured_at);
        form.set("file", file);
        await apiForm(`/projects/${pid}/evidence/upload`, form);
      } else {
        await api(`/projects/${pid}/evidence`, {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            exif: { source: "community-field-app" },
          }),
        });
      }
      setMsg("Bukti lapangan tersimpan dan tersedia untuk verifier.");
      setFile(null);
      await loadEvidence(pid);
    } catch {
      const queued = file ? { ...localItem, url: await fileToDataUrl(file) } : localItem;
      writeQueue([...readQueue(), queued]);
      setMsg("Koneksi/API tidak tersedia. Bukti disimpan lokal dan akan disinkronkan saat online.");
    } finally {
      setBusy("");
    }
  }

  async function removeEvidence(id: string) {
    if (!pid) return;
    setBusy(id);
    setErr("");
    try {
      await api(`/projects/${pid}/evidence/${id}`, { method: "DELETE" });
      setMsg("Bukti dihapus.");
      await loadEvidence(pid);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal menghapus bukti");
    } finally {
      setBusy("");
    }
  }

  async function syncPending() {
    const queue = readQueue();
    if (!queue.length) return;
    setBusy("sync");
    setErr("");
    const remaining: PendingEvidence[] = [];
    for (const item of queue) {
      try {
        await api(`/projects/${item.project_id}/evidence`, {
          method: "POST",
          body: JSON.stringify({
            type: item.type,
            url: item.url,
            lng: item.lng,
            lat: item.lat,
            captured_at: item.captured_at,
            exif: { source: "community-field-app", offline: true, local_id: item.local_id },
          }),
        });
      } catch {
        remaining.push(item);
      }
    }
    writeQueue(remaining);
    setBusy("");
    if (remaining.length === 0) {
      setMsg(`${queue.length} bukti offline berhasil disinkronkan.`);
      if (pid) loadEvidence(pid);
    } else {
      setErr(`${remaining.length} bukti masih menunggu sinkronisasi.`);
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
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <span className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-xs ${online ? "border-cyan/20 bg-cyan/10 text-cyan" : "border-amber-500/20 bg-amber-500/10 text-amber-300"}`}>
            <Icon name={online ? "cloud_done" : "cloud_off"} className="text-[16px]" />
            {online ? "Online" : "Offline"} · {pendingQueue.length} antrean
          </span>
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
                  Bisa memakai asset lokal atau upload file. File offline disimpan sebagai antrean lokal dulu.
                </span>
              </label>

              <label className="block">
                <span className="mb-1 block text-sm text-on-surface-variant">Upload foto lapangan</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="block min-h-11 w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-bold file:text-on-primary"
                />
                {file && <span className="mt-1 block text-xs text-cyan">{file.name} · {(file.size / 1024).toFixed(0)} KB</span>}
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

              {pendingQueue.length > 0 && (
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-xs text-amber-200">{pendingQueue.length} bukti menunggu sync.</p>
                    <button
                      type="button"
                      onClick={syncPending}
                      disabled={!!busy || !online}
                      className="min-h-9 rounded-lg border border-amber-400/30 px-3 text-xs font-medium text-amber-200 disabled:opacity-50"
                    >
                      Sync
                    </button>
                  </div>
                  <div className="space-y-1">
                    {pendingQueue.slice(0, 3).map((q) => (
                      <p key={q.local_id} className="truncate text-[11px] text-amber-100/80">
                        {q.project_name} · {q.type} · {new Date(q.captured_at).toLocaleTimeString("id-ID")}
                      </p>
                    ))}
                  </div>
                </div>
              )}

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
                        <img src={srcOf(item.url)} alt={`Bukti ${item.type}`} className="h-full w-full object-cover" />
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
                        <button
                          type="button"
                          onClick={() => removeEvidence(item.id)}
                          disabled={!!busy}
                          className="mt-2 inline-flex min-h-9 items-center gap-1 rounded-lg border border-rose-500/20 px-3 text-xs text-rose-300 hover:bg-rose-500/10 disabled:opacity-50"
                        >
                          <Icon name="delete" className="text-[15px]" /> Hapus
                        </button>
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
