import React, { useEffect, useState } from "react";

export type User = { email: string; role: "admin" | "user" };
export async function api(url: string, method = "GET", body?: unknown) {
  const r = await fetch(url, { method, headers: { "Content-Type": "application/json", "x-cz": "1" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? "Server not reachable.");
  return j;
}

export function Gate({ children }: { children: (u: User, logout: () => void) => React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [step, setStep] = useState<{ secret: string | null } | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { api("/api/me").then(setUser).catch(() => {}); }, []);
  if (user) return <>{children(user, () => api("/api/logout", "POST").finally(() => location.reload()))}</>;
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErr("");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (step) setUser(await api("/api/verify", "POST", f));
      else setStep(await api("/api/" + mode, "POST", f));
    } catch (x) { setErr((x as Error).message); }
  };
  return (
    <form key={step ? "code" : "password"} onSubmit={submit} className="box mx-auto mt-10 max-w-sm space-y-3">
      <h1 className="text-2xl font-bold text-teal-800">ClaimZero</h1>
      {step ? <>
        {step.secret && <p className="text-sm">In your authenticator app, choose “Enter a setup key” (time based) and add:<br /><code className="break-all font-bold">{step.secret}</code></p>}
        <input name="code" required inputMode="numeric" pattern="\d{6}" placeholder="6-digit code" className="field" autoComplete="one-time-code" />
      </> : <>
        <input name="email" type="email" required placeholder="Email" className="field" />
        <input name="password" type="password" required minLength={10} placeholder="Password (10+ characters)" className="field" />
      </>}
      {err && <p role="alert" className="text-red-700">{err}</p>}
      <button className="btn w-full">{step ? "Verify code" : mode === "login" ? "Log in" : "Create account"}</button>
      <button type="button" className="text-sm underline" onClick={() => { setErr(""); if (step) setStep(null); else setMode(mode === "login" ? "register" : "login"); }}>
        {step ? "Start again" : mode === "login" ? "New here? Create account" : "Have an account? Log in"}
      </button>
    </form>
  );
}

type Ev = { at: string; type: string; ip: string; email: string; path: string };
export function Security() {
  const [events, setEvents] = useState<Ev[]>([]);
  const [status, setStatus] = useState("Connecting…");
  useEffect(() => {
    const load = () => api("/api/admin/events").then(e => { setEvents(e); setStatus("Live, updates every 3 seconds"); }).catch(x => setStatus(x.message));
    load(); const t = setInterval(load, 3000); return () => clearInterval(t);
  }, []);
  const bad = events.filter(e => e.type !== "login_ok").length;
  return <div className="space-y-2">
    <p className="box"><b>{bad}</b> warnings in the last {events.length} events<br /><span className="text-sm">{status}</span></p>
    {events.map((e, i) => <div key={i} className={`box !p-2 text-sm ${e.type === "login_ok" ? "" : "border-l-4 !border-l-red-600"}`}>
      <b>{e.type.replaceAll("_", " ")}</b> {e.email}<br />{new Date(e.at).toLocaleTimeString()}, {e.ip}, {e.path}
    </div>)}
  </div>;
}
