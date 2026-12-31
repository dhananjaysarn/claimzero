import React, { useState } from "react";
const PROBLEM: Record<string, string> = { rejected: "rejected my claim", delayed: "not settled my claim", short: "paid less than the amount I claimed" };
const ASK: Record<string, string> = { rejected: "review the rejection and settle the claim, or give the exact policy clause and reasons in writing", delayed: "settle the claim, or tell me in writing exactly what is pending and why", short: "give an item-wise reason for each deduction with the policy clause, and pay the balance due" };

// Runs fully in the browser: nothing typed here is sent or saved
export function Letter() {
  const [f, setF] = useState({ kind: "rejected", name: "", insurer: "", policy: "", claim: "", facts: "" });
  const [done, setDone] = useState("");
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const text = `Date: ${new Date().toLocaleDateString("en-IN")}

To: The Grievance Redressal Officer, ${f.insurer || "[insurer name]"}

Subject: Complaint about claim no. ${f.claim || "[claim number]"}, policy no. ${f.policy || "[policy number]"}

Dear Sir or Madam,

I am writing because your company has ${PROBLEM[f.kind]}.

What happened: ${f.facts || "[dates, amount and what you were told]"}

Please ${ASK[f.kind]}. Please reply in writing within 14 days. If this is not resolved, I plan to take it to Bima Bharosa and, if eligible, the Insurance Ombudsman.

Enclosed: copies of my policy, claim documents and earlier messages.

Yours faithfully,
${f.name || "[your name]"}
[phone and email]`;
  const download = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" })); a.download = "claim-complaint.txt"; a.click(); };
  const input = (k: keyof typeof f, label: string) => <label className="lbl">{label}<input className="field" value={f[k]} onChange={set(String(k))} /></label>;
  return <div className="box space-y-3 text-slate-900">
    <h2 className="text-xl font-extrabold">✍️ Free complaint letter maker<span className="hint">Ready in one minute. No login. Your details stay on this device.</span></h2>
    <label className="lbl">Your problem<select className="field" value={f.kind} onChange={set("kind")}><option value="rejected">Claim rejected</option><option value="delayed">Claim delayed</option><option value="short">Paid less than claimed</option></select></label>
    <div className="grid gap-3 sm:grid-cols-2">{input("name", "Your name")}{input("insurer", "Insurance company")}{input("policy", "Policy number")}{input("claim", "Claim number")}</div>
    <label className="lbl">What happened?<textarea className="field" rows={3} value={f.facts} onChange={set("facts")} placeholder="Dates, amount, what the insurer said" /></label>
    <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-100 p-3 font-sans text-sm">{text}</pre>
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="btn" onClick={() => navigator.clipboard.writeText(text).then(() => setDone("Copied ✅"), () => setDone("Could not copy. Use Download."))}>Copy letter</button>
      <button type="button" className="chip" onClick={download}>Download</button><span role="status" className="text-sm">{done}</span>
    </div>
  </div>;
}
