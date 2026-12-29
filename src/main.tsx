import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Policy, Claim, STATUSES, DOCS, STEPS } from "./data";
import { Gate, Security, api, User } from "./auth";
import "./index.css";

type DB = { policies: Policy[]; claims: Claim[] };
const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const plus = (d: string, days: number, years = 0) => { const x = new Date(d); x.setUTCFullYear(x.getUTCFullYear() + years); x.setUTCDate(x.getUTCDate() + days); return x.toISOString().slice(0, 10); };

function App({ user, logout }: { user: User; logout: () => void }) {
  const [db, setDb] = useState<DB | null>(null);
  const [tab, setTab] = useState("Policies");
  const [err, setErr] = useState("");
  useEffect(() => { api("/api/db").then(setDb).catch(() => setErr("Cannot reach the server. Restart it and refresh.")); }, []);
  const save = (next: DB) => { setDb(next); api("/api/db", "PUT", next).then(() => setErr("")).catch(x => setErr("Not saved: " + x.message)); };
  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4">
      <header className="flex items-center justify-between"><h1 className="text-2xl font-bold text-teal-800">ClaimZero</h1><button className="underline" onClick={logout}>Log out</button></header>
      <nav className="flex flex-wrap gap-2">{["Policies", "Claims", "Estimate", "Rejected?", ...(user.role === "admin" ? ["Security"] : [])].map(t => <button key={t} onClick={() => setTab(t)} className={tab === t ? "btn" : "box !py-2"}>{t}</button>)}</nav>
      {err && <p role="alert" className="text-red-700">{err}</p>}
      {!db ? <p>Loading…</p> : tab === "Policies" ? <Policies db={db} save={save} /> : tab === "Claims" ? <Claims db={db} save={save} /> : tab === "Estimate" ? <Estimate db={db} /> : tab === "Security" ? <Security /> : <Appeal />}
    </div>
  );
}

function Policies({ db, save }: { db: DB; save: (d: DB) => void }) {
  const add = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    save({ ...db, policies: [...db.policies, { id: crypto.randomUUID(), insurer: f.insurer, type: f.type, sumInsured: +f.sumInsured, deductible: +f.deductible, copay: +f.copay }] });
    e.currentTarget.reset();
  };
  return <>
    <form onSubmit={add} className="box space-y-2">
      <input name="insurer" required placeholder="Insurer name" className="field" />
      <select name="type" className="field">{Object.keys(DOCS).map(t => <option key={t}>{t}</option>)}</select>
      <input name="sumInsured" type="number" min="1" required placeholder="Sum insured (₹)" className="field" />
      <input name="deductible" type="number" min="0" placeholder="Deductible (₹), if any" className="field" />
      <input name="copay" type="number" min="0" max="100" placeholder="Co-pay %, if any" className="field" />
      <button className="btn">Add policy</button>
    </form>
    {db.policies.map(p => <div key={p.id} className="box flex justify-between gap-2">
      <span><b>{p.insurer}</b><br />{p.type}, {inr(p.sumInsured)}</span>
      <button className="text-teal-700 underline" onClick={() => save({ ...db, claims: [...db.claims, { id: crypto.randomUUID(), policyId: p.id, date: new Date().toISOString().slice(0, 10), status: STATUSES[0], docs: [] }] })}>Start claim</button>
    </div>)}
  </>;
}

function Claims({ db, save }: { db: DB; save: (d: DB) => void }) {
  if (!db.claims.length) return <p className="box">No claims yet. Add a policy, then choose Start claim.</p>;
  const edit = (c: Claim) => save({ ...db, claims: db.claims.map(x => x.id === c.id ? c : x) });
  return <>
    <ol className="box list-decimal space-y-1 pl-8">{STEPS.map(s => <li key={s}>{s}</li>)}</ol>
    {db.claims.map(c => { const p = db.policies.find(x => x.id === c.policyId)!; return <div key={c.id} className="box space-y-2">
      <b>{p.insurer} ({p.type}), started {c.date}</b>
      <label className="block">Your status note<select className="field" value={c.status} onChange={e => edit({ ...c, status: e.target.value })}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></label>
      {DOCS[p.type].map(d => <label key={d} className="flex gap-2"><input type="checkbox" checked={c.docs.includes(d)} onChange={() => edit({ ...c, docs: c.docs.includes(d) ? c.docs.filter(x => x !== d) : [...c.docs, d] })} />{d}</label>)}
    </div>; })}
  </>;
}

function Estimate({ db }: { db: DB }) {
  const [id, setId] = useState(""); const [bill, setBill] = useState(0); const [out, setOut] = useState(0);
  const p = db.policies.find(x => x.id === id) ?? db.policies[0];
  if (!p) return <p className="box">Add a policy first.</p>;
  const est = Math.min(Math.max(0, bill - out - p.deductible) * (1 - p.copay / 100), p.sumInsured);
  return <div className="box space-y-2">
    <select className="field" value={p.id} onChange={e => setId(e.target.value)}>{db.policies.map(x => <option key={x.id} value={x.id}>{x.insurer} ({x.type})</option>)}</select>
    <input className="field" type="number" min="0" placeholder="Total bill or loss (₹)" onChange={e => setBill(+e.target.value)} />
    <input className="field" type="number" min="0" placeholder="Items your policy excludes (₹)" onChange={e => setOut(+e.target.value)} />
    <p className="text-2xl font-bold">{inr(est)}</p>
    <p className="text-sm">A rough estimate, not an insurer decision. It ignores sub-limits, waiting periods, depreciation and earlier claims. It does not apply to fixed-benefit cover such as term life.</p>
  </div>;
}

function Appeal() {
  const [kind, setKind] = useState("rejected"); const [date, setDate] = useState("");
  const from = date && (kind === "rejected" ? date : plus(date, 30));
  return <div className="box space-y-3">
    <select className="field" value={kind} onChange={e => setKind(e.target.value)}><option value="rejected">Insurer rejected my complaint</option><option value="silent">I complained and got no reply</option></select>
    <label className="block">{kind === "rejected" ? "Date of rejection" : "Date you complained"}<input type="date" className="field" value={date} onChange={e => setDate(e.target.value)} /></label>
    {from && <p className="font-semibold">Insurance Ombudsman: file between {from} and about {plus(from, 0, 1)}.</p>}
    <ol className="list-decimal space-y-1 pl-5">
      <li>Ask for the rejection reason in writing, with the policy clause.</li>
      <li>Write to the insurer's Grievance Redressal Officer with your evidence.</li>
      <li>Escalate on <a className="underline" href="https://bimabharosa.irdai.gov.in" target="_blank" rel="noreferrer">Bima Bharosa</a> or call 155255.</li>
      <li>Go to the Insurance Ombudsman (free, up to ₹50 lakh). Bima Bharosa does not forward your case there.</li>
    </ol>
    <p className="text-sm">Confirm dates and eligibility on official portals before relying on them.</p>
  </div>;
}

createRoot(document.getElementById("root")!).render(<Gate>{(user, logout) => <App user={user} logout={logout} />}</Gate>);
