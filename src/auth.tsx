import React, { useEffect, useState } from "react";
import { sb, load, removeFiles, folder } from "./supabase";
import { Landing } from "./landing";

type Mode = "login" | "register" | "forgot" | "code" | "reset";
export type User = { id: string; email: string };

export function Gate({ children }: { children: (u: User, logout: () => void) => React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [form, setForm] = useState(false);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>("login");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const [recovering, setRecovering] = useState(location.hash.includes("type=recovery"));

  async function check() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return setUser(null);
    const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (data?.nextLevel === "aal2" && data.currentLevel !== "aal2") { setForm(true); return setMode("code"); }
    if (recovering) { setForm(true); return setMode("reset"); }
    setUser({ id: session.user.id, email: session.user.email! });
  }
  useEffect(() => {
    const { data } = sb.auth.onAuthStateChange(e => { if (e === "PASSWORD_RECOVERY") { setRecovering(true); setUser(null); setForm(true); setMode("reset"); } });
    check().finally(() => setReady(true));
    return () => data.subscription.unsubscribe();
  }, []);
  const logout = () => sb.auth.signOut().finally(() => location.assign("/"));
  if (user) return <>{children(user, logout)}</>;

  if (!ready) return <p className="p-6">Loading…</p>;
  if (!form && mode === "login") return <Landing start={m => { setMode(m); setForm(true); }} />;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setMsg(""); setBusy(true);
    const { email, password, code } = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      let error: Error | null = null;
      if (mode === "login") { ({ error } = await sb.auth.signInWithPassword({ email, password })); if (!error) await check(); }
      if (mode === "register") { ({ error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin } })); if (!error) setMsg("Check your email to confirm, then log in."); }
      if (mode === "forgot") { ({ error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin })); if (!error) setMsg("If that email has an account, a reset link is on its way."); }
      if (mode === "code") {
        const f = await sb.auth.mfa.listFactors();
        ({ error } = await sb.auth.mfa.challengeAndVerify({ factorId: f.data!.totp[0].id, code })); if (!error) await check();
      }
      if (mode === "reset") { ({ error } = await sb.auth.updateUser({ password })); if (!error) location.assign("/"); }
      if (error) setMsg(error.message);
    } catch { setMsg("Something went wrong. Try again."); }
    setBusy(false);
  };
  const title = { login: "Log in", register: "Create your account", forgot: "Reset password", code: "Enter your 2FA code", reset: "Set a new password" }[mode];
  return (
    <div className="aurora grid min-h-screen place-items-center bg-gradient-to-br from-slate-900 to-indigo-900 p-4">
      <form key={mode} onSubmit={submit} className="box w-full max-w-sm space-y-4">
        <div><h1 className="text-3xl font-extrabold text-indigo-800"><img src="/logo.svg" alt="" className="mr-2 inline h-10 w-10" />ClaimMadad</h1><p className="text-sm text-slate-500">Easy help for insurance claims.</p></div>
        <button type="button" className="text-sm underline" onClick={() => { setForm(false); setMode("login"); }}>← Home</button>
        <h2 className="text-lg font-semibold">{title}</h2>
        {["login", "register", "forgot"].includes(mode) && <label className="lbl">Email<input name="email" type="email" required autoComplete="email" className="field" /></label>}
        {["login", "register", "reset"].includes(mode) && <label className="lbl">Password<input name="password" type="password" required minLength={mode === "login" ? 1 : 10} autoComplete={mode === "login" ? "current-password" : "new-password"} className="field" />{mode !== "login" && <span className="hint">At least 10 characters</span>}</label>}
        {mode === "code" && <label className="lbl">6-digit code<input name="code" required autoFocus inputMode="numeric" pattern="\d{6}" maxLength={6} className="field text-center text-2xl tracking-[0.4em]" /></label>}
        {mode === "register" && <label className="flex gap-2 text-sm"><input type="checkbox" required />I agree that ClaimMadad stores my policy details and documents so I can manage claims. I can delete them any time. I accept the <a className="underline" href="/?page=terms" target="_blank">Terms</a> and <a className="underline" href="/?page=privacy" target="_blank">Privacy policy</a>.</label>}
        {msg && <p role="status" className="rounded-xl bg-indigo-50 p-3 text-sm">{msg}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : "Continue"}</button>
        {mode === "code" || mode === "reset" ? <button type="button" className="text-sm underline" onClick={logout}>Cancel</button> :
          <div className="flex justify-between text-sm underline">
            <button type="button" onClick={() => { setMsg(""); setMode(mode === "login" ? "register" : "login"); }}>{mode === "login" ? "Create account" : "Back to log in"}</button>
            {mode === "login" && <button type="button" onClick={() => { setMsg(""); setMode("forgot"); }}>Forgot password?</button>}
          </div>}
      </form>
    </div>
  );
}

export function Account({ user, logout }: { user: User; logout: () => void }) {
  const [factor, setFactor] = useState<string | null>(null);
  const [qr, setQr] = useState<{ id: string; img: string; key: string } | null>(null);
  const [code, setCode] = useState(""); const [msg, setMsg] = useState("");
  const refresh = () => sb.auth.mfa.listFactors().then(r => setFactor(r.data?.totp[0]?.id ?? null));
  useEffect(() => { refresh(); }, []);
  const enroll = async () => {
    const list = await sb.auth.mfa.listFactors();
    for (const f of list.data?.all ?? []) if (f.status !== "verified") await sb.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp" });
    if (error) return setMsg(error.message);
    setQr({ id: data.id, img: data.totp.qr_code, key: data.totp.secret });
  };
  const verify = async () => {
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: qr!.id, code });
    if (error) return setMsg(error.message);
    setQr(null); setMsg("2FA is on."); refresh();
  };
  const changePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget;
    const { error } = await sb.auth.updateUser({ password: String(new FormData(form).get("password")) });
    setMsg(error?.message ?? "Password changed."); if (!error) form.reset();
  };
  const disable = async () => { const { error } = await sb.auth.mfa.unenroll({ factorId: factor! }); setMsg(error?.message ?? "2FA is off."); refresh(); };
  const exportData = async () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(await load(), null, 2)], { type: "application/json" }));
    a.download = "claimmadad-data.json"; a.click();
  };
  const destroy = async () => {
    if (!confirm("Delete your account, claims and documents permanently?")) return;
    try {
      for (const c of (await load()).claims) await removeFiles(c.id);
      const { error } = await sb.rpc("delete_account");
      if (error) throw error;
      logout();
    } catch (e) { setMsg((e as Error).message); }
  };
  return <div className="box mx-auto max-w-xl space-y-4">
    <h2 className="text-lg font-extrabold">Account<span className="hint">{user.email}</span></h2>
    {msg && <p role="status" className="rounded-xl bg-indigo-50 p-3 text-sm">{msg}</p>}
    {qr ? <div className="space-y-2"><img src={qr.img} alt="2FA QR code" className="mx-auto w-44 bg-white" /><p className="break-all text-sm">Or enter this key: <b>{qr.key}</b></p>
      <input className="field" inputMode="numeric" maxLength={6} placeholder="6-digit code" value={code} onChange={e => setCode(e.target.value)} /><button className="btn" onClick={verify}>Turn on 2FA</button></div>
      : <button className="btn" onClick={factor ? disable : enroll}>{factor ? "Turn off 2FA" : "Set up 2FA (recommended)"}</button>}
    <form onSubmit={changePassword} className="space-y-2"><label className="lbl">New password<input name="password" type="password" required minLength={10} autoComplete="new-password" className="field" /></label><button className="chip">Change password</button></form>
    <p className="hint">Privacy: we store your email, policy details, claim notes and uploaded documents in Supabase (Mumbai region), only to run this service.</p>
    <div className="flex gap-4"><button className="underline" onClick={exportData}>Download my data</button><button className="text-red-700 underline" onClick={destroy}>Delete account</button></div>
  </div>;
}

export function Files({ claimId }: { claimId: string }) {
  const [files, setFiles] = useState<string[]>([]); const [msg, setMsg] = useState("");
  const refresh = async () => { const r = await sb.storage.from("docs").list(await folder(claimId)); setFiles(r.data?.map(f => f.name) ?? []); if (r.error) setMsg(r.error.message); };
  useEffect(() => { refresh(); }, [claimId]);
  const upload = async (file?: File) => {
    if (!file) return;
    setMsg("Uploading…");
    const { error } = await sb.storage.from("docs").upload(`${await folder(claimId)}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`, file);
    setMsg(error?.message ?? ""); refresh();
  };
  const open = async (n: string) => { const { data } = await sb.storage.from("docs").createSignedUrl(`${await folder(claimId)}/${n}`, 60, { download: true }); if (data) location.assign(data.signedUrl); };
  const remove = async (n: string) => { if (confirm("Delete this file?")) { await sb.storage.from("docs").remove([`${await folder(claimId)}/${n}`]); refresh(); } };
  return <div className="space-y-2">
    <label className="lbl">Upload a document<input type="file" accept=".pdf,.jpg,.jpeg,.png" className="field" onChange={e => { upload(e.target.files?.[0]); e.target.value = ""; }} /><span className="hint">PDF, JPG or PNG, up to 5 MB</span></label>
    {msg && <p className="text-sm">{msg}</p>}
    {files.map(n => <p key={n} className="flex justify-between gap-2 text-sm"><button className="break-all text-left underline" onClick={() => open(n)}>{n.replace(/^\d+-/, "")}</button><button className="text-red-700" onClick={() => remove(n)}>Remove</button></p>)}
  </div>;
}
