import React, { useState } from "react";
import { Letter } from "./letter";
import { Footer, PAGES } from "./pages";
const P = [{"slug": "claim-rejected", "icon": "❌", "q": "My claim was rejected", "steps": ["Ask the insurer for the reason in writing, with the policy clause.", "Send your reply and proof to the insurer's Grievance Redressal Officer.", "Still unhappy? Complain on Bima Bharosa (bimabharosa.irdai.gov.in) or call 155255.", "Then you can go to the Insurance Ombudsman. It is free."]}, {"slug": "claim-delayed", "icon": "⏳", "q": "My claim is stuck or delayed", "steps": ["Note your claim number and the date you sent the last document.", "Ask the insurer in writing what is still pending.", "Complain to the Grievance Redressal Officer and keep a copy.", "No answer? Go to Bima Bharosa or call 155255."]}, {"slug": "claim-documents", "icon": "📄", "q": "Which papers do I need?", "steps": ["Claim form and ID proof.", "Health: discharge summary, bills, reports and prescriptions.", "Motor: RC, driving licence, photos, and FIR if theft or third party.", "Life: death certificate and nominee's ID and bank details. Your insurer's list is final."]}, {"slug": "start-claim", "icon": "🚀", "q": "I need to make a claim", "steps": ["Tell your insurer or TPA as soon as possible.", "Collect your papers and keep copies.", "File only through the insurer's official website, app or branch.", "Save the claim number and every reply."]}];
export function Landing({ start }: { start: (m: "login" | "register") => void }) {
  const [pick, setPick] = useState(0);
  return <div className="aurora min-h-screen bg-gradient-to-b from-indigo-950 to-indigo-800 text-white">
    <div className="mx-auto max-w-3xl space-y-6 p-4">
      <header className="flex items-center justify-between"><b className="text-xl"><img src="/logo.svg" alt="" className="mr-2 inline h-9 w-9" />ClaimMadad</b><button className="underline" onClick={() => start("login")}>Log in</button></header>
      <div className="rise"><h1 className="text-4xl font-extrabold">Insurance claim problem?<br />We help you fix it.</h1><p className="mt-2 text-indigo-200">Insurance claim guidance and assistance for India: know your steps, send the right letter, track your claim. No login needed to start.</p></div>
      <div className="grid grid-cols-2 gap-3">{P.map((p, i) => <button key={p.slug} aria-pressed={pick === i} onClick={() => setPick(i)} className={"rounded-2xl p-4 text-left font-semibold transition hover:-translate-y-1 " + (pick === i ? "bg-amber-300 text-slate-900" : "bg-white/10")}><span className="block text-3xl">{p.icon}</span>{p.q}</button>)}</div>
      <div className="box text-slate-900"><ol className="space-y-3">{P[pick].steps.map((s, i) => <li key={s} className="flex gap-3"><b className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-indigo-700 text-sm text-white">{i + 1}</b>{s}</li>)}</ol>
        <button className="btn mt-4 w-full" onClick={() => start("register")}>Track my claim free</button></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{["health", "motor", "life", "rejection", "delay", "documents", "process"].map(k => <a key={k} href={"/?page=" + k} className="rounded-2xl bg-white/10 p-3 text-sm font-semibold hover:bg-white/20">{PAGES[k]} →<br /><span className="font-normal text-indigo-200">हिन्दी · मराठी</span></a>)}</div>
      <Letter />
      <nav className="flex flex-wrap gap-3 text-sm underline">{P.map(p => <a key={p.slug} href={"/" + p.slug + ".html"}>{p.q}</a>)}</nav>
      <p className="text-xs text-indigo-200">General guidance, not legal advice. ClaimMadad is not an insurer or a government website.</p>
      <Footer />
    </div>
  </div>;
}
