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
  const [pw, setPw] = useState(""); const [show, setShow] = useState(false); const [busy, setBusy] = useState(false);
  useEffect(() => { api("/api/me").then(setUser).catch(() => {}); }, []);
  if (user) return <>{children(user, () => api("/api/logout", "POST").finally(() => location.reload()))}</>;
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErr(""); setBusy(true);
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (step) setUser(await api("/api/verify", "POST", f));
      else setStep(await api("/api/" + mode, "POST", f));
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  const score = [pw.length >= 10, /[A-Z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-slate-900 to-indigo-900 p-4">
      <form key={step ? "code" : "password"} onSubmit={submit} className="box w-full max-w-sm space-y-4">
        <div><h1 className="text-3xl font-extrabold text-indigo-800">ClaimZero</h1><p className="text-sm text-slate-500">Your insurance claims, organised.</p></div>
        <h2 className="text-lg font-semibold">{step ? "Step 2 of 2: verify it is you" : mode === "login" ? "Log in" : "Create your account"}</h2>
        {step ? <>
          {step.secret && <div className="rounded-xl bg-indigo-50 p-3 text-sm">In your authenticator app, choose “Enter a setup key” (time based):
            <code className="mt-1 block break-all font-bold">{step.secret}</code>
            <button type="button" className="underline" onClick={() => navigator.clipboard.writeText(step.secret!)}>Copy key</button></div>}
          <label className="lbl">6-digit code<input name="code" required autoFocus inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="one-time-code" className="field text-center text-2xl tracking-[0.5em]" /></label>
        </> : <>
          <label className="lbl">Email<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="field" /></label>
          <label className="lbl">Password<input name="password" type={show ? "text" : "password"} required minLength={10} value={pw} onChange={e => setPw(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} className="field" />
            <span className="hint">At least 10 characters{mode === "register" && pw ? `. Strength: ${["Weak", "Weak", "Fair", "Good", "Strong"][score]}` : ""}</span></label>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={show} onChange={() => setShow(!show)} />Show password</label>
        </>}
        {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : step ? "Verify code" : mode === "login" ? "Continue" : "Create account"}</button>
        <button type="button" className="w-full text-sm underline" onClick={() => { setErr(""); if (step) setStep(null); else setMode(mode === "login" ? "register" : "login"); }}>
          {step ? "Start again" : mode === "login" ? "New here? Create account" : "Have an account? Log in"}
        </button>
      </form>
    </div>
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
