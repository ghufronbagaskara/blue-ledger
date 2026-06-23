"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { setSession } from "@/lib/auth";

const ROLES = [
  ["community", "Komunitas"],
  ["buyer", "Pembeli"],
  ["verifier", "Verifikator"],
] as const;

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState("community");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const body =
        mode === "register"
          ? { email, password, role, display_name: name }
          : { email, password };
      const res = await api(`/auth/${mode}`, { method: "POST", body: JSON.stringify(body) });
      setSession(res.access_token, res.role);
      // honor ?next= from the calculator offset hand-off (buyer-only target)
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(next && res.role === "buyer" ? next : `/${res.role}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-8">
        <h1 className="text-center font-display text-2xl font-bold">
          Blue<span className="text-gold">Ledger</span>
        </h1>
        <p className="mt-1 text-center text-sm text-muted">Platform Perdagangan Karbon Biru</p>

        <div className="mt-6 grid grid-cols-2 rounded-xl border border-border p-1 text-sm">
          {(["login", "register"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-lg py-2 ${mode === m ? "bg-gold text-bg" : "text-muted"}`}
            >
              {m === "login" ? "Masuk" : "Daftar"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "register" && (
            <>
              <input
                className="w-full rounded-xl border border-border bg-surface-2 px-4 py-2.5 outline-none focus:border-cyan"
                placeholder="Nama"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <div className="grid grid-cols-3 gap-2">
                {ROLES.map(([v, label]) => (
                  <button
                    type="button"
                    key={v}
                    onClick={() => setRole(v)}
                    className={`rounded-xl border px-2 py-2 text-xs ${
                      role === v ? "border-gold text-gold" : "border-border text-muted"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
          <input
            className="w-full rounded-xl border border-border bg-surface-2 px-4 py-2.5 outline-none focus:border-cyan"
            type="email"
            placeholder="nama@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="w-full rounded-xl border border-border bg-surface-2 px-4 py-2.5 outline-none focus:border-cyan"
            type="password"
            placeholder="Kata sandi"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {err && <p className="text-sm text-red-400">{err}</p>}
          <button
            disabled={busy}
            className="w-full rounded-xl bg-gold py-3 font-semibold text-bg hover:bg-gold-600 disabled:opacity-60"
          >
            {busy ? "..." : mode === "login" ? "Masuk" : "Daftar"}
          </button>
        </form>
      </div>
    </main>
  );
}
