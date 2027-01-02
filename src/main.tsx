import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Policy, Claim, STATUSES, DOCS, STEPS, estimate, ombudsman, plus } from "./data";
import { Gate, Account, Files, User } from "./auth";
import { load, sync, DB } from "./supabase";
import { Letter } from "./letter";
import { Page, Footer, PAGES } from "./pages";
import { remind } from "./ics";
import "./index.css";

type Props = { db: DB; save: (d: DB) => void; go: (t: string) => void };
const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const today = () => new Date().toLocaleDateString("en-CA");
const ICON: Record<string, string> = { Health: "🏥", Life: "🛡️", Motor: "🚗", Travel: "✈️", Home: "🏠" };

const LABEL: Record<string, string> = { Home: "🏠 Home", Policies: "📋 My policies", Claims: "📂 My claims", Estimate: "🧮 How much will I get?", "Rejected?": "❌ Claim rejected?", News: "📰 News", Account: "👤 Account" };

function Money({ label, hint, value, set, required }: { label: string; hint?: string; value: string; set: (v: string) => void; required?: boolean }) {
  return <label className="lbl">{label}<input className="field" type="number" inputMode="numeric" min={required ? 1 : 0} required={required} value={value} onChange={e => set(e.target.value)} placeholder="0" />
    <span className="hint">{value ? inr(+value) : hint}</span></label>;
}

function App({ user, logout }: { user: User; logout: () => void }) {
  const [db, setDb] = useState<DB | null>(null);
  const [tab, go] = useState("Home");
  const [err, setErr] = useState("");
  useEffect(() => { load().then(setDb).catch(x => setErr(x.message)); }, []);
  const save = (next: DB) => { const prev = db!; setDb(next); sync(prev, next).then(() => setErr("")).catch(x => setErr("Not saved, refresh and try again: " + x.message)); };
  const tabs = ["Home", "Policies", "Claims", "Estimate", "Rejected?", "News", "Account"];
  return <>
    <header className="bg-gradient-to-r from-slate-900 to-indigo-900 text-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between p-4">
        <span className="text-xl font-extrabold"><img src="/logo.svg" alt="" className="mr-2 inline h-8 w-8" />ClaimMadad</span>
        <button className="text-sm underline" onClick={logout}>Log out</button>
      </div>
    </header>
    <nav className="sticky top-0 z-10 border-b border-slate-200 bg-slate-100"><div className="mx-auto flex max-w-5xl gap-2 overflow-x-auto p-3">{tabs.map(t => <button key={t} aria-current={tab === t ? "page" : undefined} onClick={() => go(t)} className={"chip " + (tab === t ? "chip-on" : "")}>{LABEL[t]}</button>)}</div></nav>
    <main className="mx-auto max-w-5xl space-y-4 p-4">
      {err && <p role="alert" className="box text-red-700">{err}</p>}
      {!db ? <p>Loading…</p> : tab === "Home" ? <Home db={db} save={save} go={go} /> : tab === "Policies" ? <Policies db={db} save={save} go={go} /> : tab === "Claims" ? <Claims db={db} save={save} go={go} /> : tab === "Estimate" ? <Estimate db={db} /> : tab === "News" ? <News /> : tab === "Account" ? <Account user={user} logout={logout} /> : <><Appeal /><div className="mx-auto max-w-xl"><Letter /></div></>}
    </main>
    <Footer />
  </>;
}

type Item = { title: string; link: string; source: string; date: number; topic: string };
function News() {
  const [live, setLive] = useState<{ at: number; items: Item[]; sources: { name: string; ok: boolean }[] } | null>(null);
  const [msg, setMsg] = useState("Fetching latest news…");
  const [topic, setTopic] = useState("All");
  useEffect(() => {
    const load = () => fetch("/api/live").then(r => { if (!r.ok) throw new Error("News is unavailable right now."); return r.json(); }).then(d => { setLive(d); setMsg(""); }).catch(x => setMsg(x.message));
    load(); const t = setInterval(load, 15 * 60000); return () => clearInterval(t);
  }, []);
  const items = (live?.items ?? []).filter(i => topic === "All" || i.topic === topic).slice(0, 12);
  return <>
    <h2 className="text-lg font-extrabold">Live insurance news</h2>
    {msg && <p className="box">{msg}</p>}
    {live && <><div className="flex gap-2 overflow-x-auto">{["All", ...live.sources.filter(s => s.ok).map(s => s.name)].map(n => <button key={n} onClick={() => setTopic(n)} className={"chip " + (topic === n ? "chip-on" : "")}>{n}</button>)}</div>
      <p className="hint">{live.sources.filter(s => s.ok).length} of {live.sources.length} feeds working{live.at ? `, updated ${new Date(live.at).toLocaleTimeString()}` : ""}. Headlines belong to their publishers and are not verified by ClaimMadad.</p></>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map(i => <a key={i.link} href={i.link} target="_blank" rel="noreferrer" className="box flex flex-col justify-between gap-3 hover:border-indigo-600"><b className="text-sm">{i.title}</b><span className="text-xs text-slate-500">{i.source}{i.date ? ", " + new Date(i.date).toLocaleDateString("en-IN") : ""}</span></a>)}</div>
  </>;
}

function Home({ db, go }: Props) {
  const open = db.claims.filter(c => c.status !== "Settled").length;
  const due = db.policies.filter(p => p.endDate && p.endDate >= today() && p.endDate <= plus(today(), 30)).length;
  const next = db.claims.find(c => c.status === "Preparing" || c.status === "Insurer asked for documents");
  return <>
    <div className="grid grid-cols-3 gap-3">{([["Policies", db.policies.length, "Policies"], ["Open claims", open, "Claims"], ["Expiring in 30 days", due, "Policies"]] as const).map(([l, n, t]) => <button key={l} onClick={() => go(t)} className="box text-left"><span className="block text-3xl font-extrabold text-indigo-800">{n}</span><span className="text-sm">{l}</span></button>)}</div>
    <div className="box flex flex-wrap items-center justify-between gap-3"><b>{next ? "Next step: finish the documents for your open claim" : db.policies.length ? "✅ Nothing pending right now" : "👋 Start here: add your first policy"}</b><button className="btn" onClick={() => go(next ? "Claims" : "Policies")}>{next ? "Open claims" : "Policies"}</button></div>
    <h2 className="text-lg font-extrabold">Official help</h2>
    <div className="grid gap-3 sm:grid-cols-3">{[["Bima Bharosa", "Register and track an insurance complaint", "https://bimabharosa.irdai.gov.in"], ["Insurance Ombudsman", "Free dispute resolution", "https://www.cioins.co.in"], ["IRDAI", "Regulator circulars and consumer information", "https://irdai.gov.in"]].map(([n, d, u]) => <a key={n} href={u} target="_blank" rel="noreferrer" className="box hover:border-indigo-600"><b>{n} ↗</b><span className="hint">{d}</span></a>)}</div>
  </>;
}

function Policies({ db, save, go }: Props) {
  const blank = { insurer: "", type: "Health", sumInsured: "", deductible: "", copay: "", endDate: "" };
  const [f, setF] = useState(blank);
  const set = (k: keyof typeof blank) => (v: string) => setF(o => ({ ...o, [k]: v }));
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    save({ ...db, policies: [...db.policies, { id: crypto.randomUUID(), insurer: f.insurer.trim(), type: f.type, sumInsured: +f.sumInsured, deductible: +f.deductible, copay: +f.copay, endDate: f.endDate }] });
    setF(blank);
  };
  const start = (p: Policy) => { save({ ...db, claims: [...db.claims, { id: crypto.randomUUID(), policyId: p.id, date: today(), status: STATUSES[0], docs: [] }] }); go("Claims"); };
  return <div className="grid items-start gap-4 md:grid-cols-2">
    <form onSubmit={add} className="box space-y-4">
      <h2 className="text-lg font-extrabold">Add a policy</h2>
      <fieldset><legend className="lbl">Type of cover</legend><div className="mt-1 grid grid-cols-5 gap-1">{Object.keys(DOCS).map(t => <button type="button" key={t} aria-pressed={f.type === t} onClick={() => set("type")(t)} className={"rounded-xl border p-2 text-xs font-semibold " + (f.type === t ? "border-indigo-700 bg-indigo-50" : "border-slate-200")}><span className="block text-xl">{ICON[t]}</span>{t}</button>)}</div></fieldset>
      <label className="lbl">Insurance company<input className="field" required maxLength={80} value={f.insurer} onChange={e => set("insurer")(e.target.value)} placeholder="Name on your policy" /></label>
      <Money label="Sum insured (₹)" hint="The maximum cover on your policy" required value={f.sumInsured} set={set("sumInsured")} />
      <div className="grid grid-cols-2 gap-3">
        <Money label="Deductible (₹)" hint="Leave empty if none" value={f.deductible} set={set("deductible")} />
        <label className="lbl">Co-pay (%)<input className="field" type="number" min="0" max="100" value={f.copay} onChange={e => set("copay")(e.target.value)} placeholder="0" /><span className="hint">Your share of each claim</span></label>
      </div>
      <label className="lbl">Policy end date<input className="field" type="date" value={f.endDate} onChange={e => set("endDate")(e.target.value)} /><span className="hint">Optional, for renewal alerts</span></label>
      <button className="btn w-full">Save policy</button>
    </form>
    <div className="space-y-3">
      {!db.policies.length && <p className="box">No policies yet. Your saved policies appear here.</p>}
      {db.policies.map(p => <div key={p.id} className="box space-y-3">
        <p><span className="text-2xl">{ICON[p.type]}</span> <b>{p.insurer}</b><span className="hint">{p.type} cover, {inr(p.sumInsured)}{p.endDate ? `, ends ${p.endDate}` : ""}</span></p>
        <div className="flex flex-wrap gap-3"><button className="btn" onClick={() => start(p)}>Start claim</button>
          {p.endDate && <button className="chip" onClick={() => remind(`Renew ${p.type} policy: ${p.insurer}`, p.endDate!)}>🔔 Renewal reminder</button>}
          <button className="text-sm text-red-700 underline" onClick={() => confirm("Delete this policy and its claims?") && save({ policies: db.policies.filter(x => x.id !== p.id), claims: db.claims.filter(c => c.policyId !== p.id) })}>Delete</button></div>
      </div>)}
    </div>
  </div>;
}

function Claims({ db, save, go }: Props) {
  if (!db.claims.length) return <div className="box space-y-3"><p>No claims yet.</p><button className="btn" onClick={() => go("Policies")}>Choose a policy</button></div>;
  const edit = (c: Claim) => save({ ...db, claims: db.claims.map(x => x.id === c.id ? c : x) });
  return <>
    <ol className="box list-decimal space-y-1 pl-9 text-sm">{STEPS.map(s => <li key={s}>{s}</li>)}</ol>
    {db.claims.map(c => {
      const p = db.policies.find(x => x.id === c.policyId); if (!p) return null;
      const done = DOCS[p.type].filter(d => c.docs.includes(d)).length;
      return <div key={c.id} className="box space-y-4">
        <h2 className="font-extrabold">{ICON[p.type]} {p.insurer}<span className="hint">Started {c.date}</span></h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="lbl">Status (your note)<select className="field" value={c.status} onChange={e => edit({ ...c, status: e.target.value })}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></label>
          <label className="lbl">Date of incident<input className="field" type="date" max={today()} value={c.incident ?? ""} onChange={e => edit({ ...c, incident: e.target.value })} /></label>
          <Money label="Claim amount (₹)" value={c.amount ? String(c.amount) : ""} set={v => edit({ ...c, amount: +v })} />
        </div>
        <div><p className="lbl">Documents: {done} of {DOCS[p.type].length}</p><progress className="w-full accent-indigo-700" value={done} max={DOCS[p.type].length} />
          <div className="grid gap-2 sm:grid-cols-2">{DOCS[p.type].map(d => <label key={d} className="flex gap-2 rounded-xl border border-slate-200 p-3 text-sm"><input type="checkbox" checked={c.docs.includes(d)} onChange={() => edit({ ...c, docs: c.docs.includes(d) ? c.docs.filter(x => x !== d) : [...c.docs, d] })} />{d}</label>)}</div></div>
        <Files claimId={c.id} />
        <button className="text-sm text-red-700 underline" onClick={() => confirm("Delete this claim?") && save({ ...db, claims: db.claims.filter(x => x.id !== c.id) })}>Delete claim</button>
      </div>;
    })}
  </>;
}

function Estimate({ db }: { db: DB }) {
  const [id, setId] = useState(""); const [bill, setBill] = useState(""); const [out, setOut] = useState("");
  const p = db.policies.find(x => x.id === id) ?? db.policies[0];
  if (!p) return <p className="box">Add a policy first.</p>;
  const { share, est } = estimate(+bill, +out, p);
  return <div className="grid items-start gap-4 md:grid-cols-2">
    <div className="box space-y-4">
      <label className="lbl">Policy<select className="field" value={p.id} onChange={e => setId(e.target.value)}>{db.policies.map(x => <option key={x.id} value={x.id}>{x.insurer} ({x.type})</option>)}</select></label>
      <Money label="Total bill or loss (₹)" value={bill} set={setBill} />
      <Money label="Items your policy excludes (₹)" hint="Check the exclusions in your policy" value={out} set={setOut} />
    </div>
    <div className="box space-y-2">
      <p className="lbl">Rough estimate</p><p className="text-4xl font-extrabold text-indigo-800">{inr(est)}</p>
      <p className="text-sm">Deductible: {inr(p.deductible)}. Co-pay: {inr(share)}. Cover limit: {inr(p.sumInsured)}.</p>
      <p className="hint">Not an insurer decision. It ignores sub-limits, waiting periods, depreciation and earlier claims, and does not apply to fixed-benefit cover such as term life.</p>
    </div>
  </div>;
}

function Appeal() {
  const [kind, setKind] = useState("rejected"); const [date, setDate] = useState("");
  const window_ = date ? ombudsman(kind as "rejected" | "silent", date) : null;
  return <div className="box mx-auto max-w-xl space-y-4">
    <h2 className="text-lg font-extrabold">Challenge a decision</h2>
    <label className="lbl">What happened?<select className="field" value={kind} onChange={e => setKind(e.target.value)}><option value="rejected">Insurer rejected my complaint</option><option value="silent">I complained and got no reply</option></select></label>
    <label className="lbl">{kind === "rejected" ? "Date of rejection" : "Date you complained"}<input type="date" max={today()} className="field" value={date} onChange={e => setDate(e.target.value)} /></label>
    {window_ && <p className="rounded-xl bg-indigo-50 p-3 font-semibold">Insurance Ombudsman: file between {window_.from} and about {window_.until}.</p>}
    {window_ && <button className="chip" onClick={() => remind("Last date to approach Insurance Ombudsman", window_.until)}>🔔 Add last date to calendar</button>}
    <ol className="list-decimal space-y-1 pl-5 text-sm">
      <li>Ask for the rejection reason in writing, with the policy clause.</li>
      <li>Write to the insurer’s Grievance Redressal Officer with your evidence.</li>
      <li>Escalate on <a className="underline" href="https://bimabharosa.irdai.gov.in" target="_blank" rel="noreferrer">Bima Bharosa</a> or call 155255.</li>
      <li>Go to the Insurance Ombudsman (free, up to ₹50 lakh). Bima Bharosa does not forward your case there.</li>
    </ol>
    <p className="hint">Confirm dates and eligibility on official portals.</p>
  </div>;
}

class Safe extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  declare props: { children: React.ReactNode };
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="box m-4 space-y-3"><p>Something went wrong.</p><button className="btn" onClick={() => location.assign("/")}>Reload</button></div> : this.props.children; }
}
const page = new URLSearchParams(location.search).get("page") ?? "";
createRoot(document.getElementById("root")!).render(<Safe>{Object.hasOwn(PAGES, page) ? <Page id={page} /> : <Gate>{(user, logout) => <App user={user} logout={logout} />}</Gate>}</Safe>);
