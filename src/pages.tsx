import React, { useEffect, useState } from "react";
import { sb } from "./supabase";
import { Topic, TOPICS } from "./guides";

export const PAGES: Record<string, string> = { health: "Health Insurance", motor: "Motor Insurance", life: "Life Insurance", rejection: "Claim Rejection", delay: "Claim Delay", documents: "Claim Documents", process: "Claim Process", about: "About us", guide: "Guide", faq: "Q&A", reviews: "Reviews", contact: "Contact us", terms: "Terms", privacy: "Privacy policy", cookies: "Cookies", deletion: "Data deletion", rules: "Review rules", security: "Security", legal: "Disclaimer", services: "Services", pricing: "Pricing", help: "Help", grievance: "Grievance redressal", copyright: "Copyright", accessibility: "Accessibility", sitemap: "Sitemap" };
export const Footer = () => <footer className="mx-auto flex max-w-3xl flex-wrap justify-center gap-4 p-6 text-sm underline">{Object.entries(PAGES).map(([k, v]) => <a key={k} href={"/?page=" + k}>{v}</a>)}</footer>;

const TEXT: Record<string, [string, string][]> = {
  about: [["Who operates it", "ClaimMadad is an independent project run by Dhananjay. Reach us through Contact us."], ["What we do", "ClaimMadad is an insurance claim guidance and assistance platform for India. It helps people in India understand insurance claims, prepare papers, write complaints and keep track of progress."], ["What we are not", "We are not an insurer, broker, agent or government service. We do not approve claims or promise money."], ["Status", "This is an early-stage project. Tell us what would help you through the Contact page."]],
  guide: [["1. Add your policy", "Sign up, open My policies and enter the insurer, cover type and sum insured."], ["2. Start a claim", "Tell your insurer quickly, then tick off documents and upload copies."], ["3. Track it", "Update the status as your insurer replies."], ["4. If it goes wrong", "Use Claim rejected? to get dates, steps and a complaint letter."]],
  terms: [["Using the service", "Use ClaimMadad only for your own lawful claims, with accurate information. Keep your password safe."], ["No guarantee", "Guidance, estimates and dates may be wrong or out of date. Your policy wording, your insurer and official authorities decide."], ["Your content", "You own what you upload. Do not upload anything you have no right to share."], ["Changes and closure", "We may change or stop the service, or remove abusive accounts and reviews. You can delete your account any time. Indian law applies."]],
  privacy: [["What we collect", "Email, password (stored only as a hash by Supabase), policy details, claim notes, documents you upload, reviews and contact messages. Documents may include health information."], ["Why we use it", "To run your account, store your claim records and reply to you, based on your consent. We do not sell your data or use it for advertising."], ["Who processes it", "Supabase stores data in Mumbai. Vercel hosts the site and Render fetches news; they process technical data such as IP addresses. Google Fonts serves our typeface."], ["How long", "Account data is kept until you delete it or your account. Contact messages are kept until handled or until you ask us to remove them. Provider backups and logs may last a little longer."], ["Your rights", "You can access, download, correct or delete your data and withdraw consent. Use Account or Contact us. Indian data protection law, including the DPDP Act as it comes into force, applies."], ["Children", "ClaimMadad is for people aged 18 or above."]],
  services: [["Claim tracking", "Save policies, follow each claim and upload documents."], ["Checklists and estimate", "Know which papers to collect and get a rough amount."], ["Complaint letter maker", "Create a letter for rejected, delayed or underpaid claims."], ["Insurance news", "Headlines from several publishers."]],
  pricing: [["Free", "ClaimMadad is currently free. We take no payments, so there is nothing to refund or cancel."], ["If this changes", "Any price will be shown clearly before you are asked to pay."]],
  grievance: [["Complaint about ClaimMadad", "Send it through Contact us, starting your message with the word Grievance. Include what happened and the page."], ["What happens next", "We read it and reply to the email you give."], ["Complaint about your insurer", "We cannot decide it. Write to the insurer's Grievance Redressal Officer, then use Bima Bharosa (bimabharosa.irdai.gov.in) or the Insurance Ombudsman."]],
  copyright: [["Our content", "The ClaimMadad name, logo, text and design belong to the project owner unless stated otherwise."], ["Other content", "News headlines and official names belong to their owners."], ["Report a problem", "If something here infringes your rights, tell us through Contact us with the page link."]],
  accessibility: [["Our aim", "We want ClaimMadad to work with keyboards, screen readers and small screens, and to reduce motion when your device asks."], ["Current status", "No formal accessibility audit has been done yet."], ["Tell us", "If something is hard to use, send us a message through Contact us."]],
  cookies: [["What we store", "We use your browser's local storage to keep you logged in. We do not set advertising or analytics cookies."], ["Your control", "Log out or clear your browser storage to remove it."]],
  deletion: [["Delete everything yourself", "Log in, open Account and choose Delete account. This removes your account, policies, claims, documents and review."], ["Delete only part", "Delete single claims, policies or files in the app, or your review on the Reviews page."], ["Contact messages", "Ask us through Contact us to remove them."]],
  rules: [["One honest review", "One review per account, based on your own experience. We do not write or pay for reviews."], ["Moderation", "Reviews are checked before they appear. We remove abuse, spam and personal details. A low rating alone is never a reason to reject one."]],
  security: [["How we protect you", "HTTPS, per-user database rules, private document storage and optional two-step login."], ["Your part", "Use a strong, unique password and turn on 2FA in Account."], ["Report a problem", "Tell us through Contact us. No system is completely secure."]],
  legal: [["Not legal or financial advice", "Information here is general. Consult a qualified professional for your case."], ["No affiliation", "ClaimMadad is not connected with IRDAI, the Insurance Ombudsman or any insurer. Their names belong to them."], ["News", "Headlines and links belong to their publishers and are not verified by us."]],
};
const FAQ: [string, string][] = [["Is it free?", "Yes, it is currently free."], ["Do you file my claim?", "No. You file with your insurer through its official channels. We help you prepare and track."], ["My claim was rejected. What now?", "Ask for written reasons, complain to the insurer's Grievance Redressal Officer, then use Bima Bharosa or the Insurance Ombudsman."], ["Is my data safe?", "Each account can read only its own records. You can turn on 2FA. No online service is risk free."], ["Is the estimate final?", "No. Only your insurer decides the amount."], ["I forgot my password.", "Use Forgot password on the login screen."]];

type Review = { name: string; rating: number; comment: string; ease: number | null; clarity: number | null; helpful: number | null; recommend: boolean | null; created_at: string };
const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);
const CATS = [["ease", "Ease of use"], ["clarity", "Clear guidance"], ["helpful", "Helped my problem"]] as const;
const avg = (a: number[]) => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : "-";

function Stars({ label, value, set }: { key?: string; label: string; value: number; set: (n: number) => void }) {
  return <div role="group" aria-label={label} className="flex items-center justify-between gap-2"><span className="lbl">{label}</span><span>{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-label={n + " stars"} aria-pressed={value === n} className="text-3xl text-amber-500 hover:scale-125" onClick={() => set(n)}>{n <= value ? "★" : "☆"}</button>)}</span></div>;
}

function Reviews() {
  const [list, setList] = useState<Review[] | null>(null); const [uid, setUid] = useState("");
  const [score, setScore] = useState<Record<string, number>>({}); const [msg, setMsg] = useState("");
  const [only, setOnly] = useState(0); const [sort, setSort] = useState("new");
  const load = () => sb.from("reviews").select("name,rating,comment,ease,clarity,helpful,recommend,created_at").eq("approved", true).order("created_at", { ascending: false }).limit(500).then(r => { setList((r.data ?? []) as Review[]); if (r.error) setMsg("Could not load reviews."); });
  useEffect(() => { load(); sb.auth.getSession().then(r => setUid(r.data.session?.user.id ?? "")); }, []);
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget;
    if (!score.rating) return setMsg("Choose an overall star rating.");
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const { error } = await sb.from("reviews").insert({ name: f.name.trim(), comment: f.comment.trim(), ...score, recommend: f.recommend ? f.recommend === "yes" : null });
    setMsg(!error ? "Thank you. Your review appears after a check." : error.code === "23505" ? "You have already posted a review. Delete it first to post again." : "Could not send. Check your entries.");
    if (!error) { form.reset(); setScore({}); }
  };
  const remove = async () => {
    if (!confirm("Delete your review?")) return;
    const { error } = await sb.from("reviews").delete().gte("rating", 1);
    setMsg(error ? "Could not delete. Try again." : "Your review is deleted."); load();
  };
  const all = list ?? [];
  const shown = all.filter(r => !only || r.rating === only).sort((a, b) => sort === "high" ? b.rating - a.rating : sort === "low" ? a.rating - b.rating : b.created_at.localeCompare(a.created_at));
  const answered = all.filter(r => r.recommend !== null);
  return <>
    {list && !all.length && <p className="box">No reviews yet. Be the first.</p>}
    {all.length > 0 && <div className="box grid gap-4 sm:grid-cols-2">
      <div><p className="text-5xl font-extrabold text-indigo-800">{avg(all.map(r => r.rating))}</p><p>{all.length} review(s)</p>
        {answered.length > 0 && <p className="text-sm">{Math.round(100 * answered.filter(r => r.recommend).length / answered.length)}% of those who answered would recommend us</p>}
        {CATS.map(([k, l]) => <p key={k} className="flex justify-between text-sm"><span>{l}</span><b>{avg(all.flatMap(r => r[k] ? [r[k]!] : []))}</b></p>)}</div>
      <div>{[5, 4, 3, 2, 1].map(n => <button key={n} aria-pressed={only === n} onClick={() => setOnly(only === n ? 0 : n)} className={"flex w-full items-center gap-2 rounded p-1 text-sm " + (only === n ? "bg-indigo-100" : "")}>{n}★<progress className="w-full accent-amber-500" value={all.filter(r => r.rating === n).length} max={all.length} />{all.filter(r => r.rating === n).length}</button>)}<p className="hint">Tap a bar to filter.</p></div>
    </div>}
    {all.length > 0 && <label className="lbl">Sort<select className="field" value={sort} onChange={e => setSort(e.target.value)}><option value="new">Newest</option><option value="high">Highest rated</option><option value="low">Lowest rated</option></select></label>}
    {shown.map((r, i) => <div key={i} className="box"><p className="text-amber-500" aria-label={r.rating + " out of 5"}>{stars(r.rating)}</p><p>{r.comment}</p><p className="text-sm"><b>{r.name}</b>, {new Date(r.created_at).toLocaleDateString("en-IN")}</p></div>)}
    {uid ? <form onSubmit={send} className="box space-y-3">
      <h2 className="font-bold">Rate ClaimMadad</h2>
      {[["rating", "Overall"], ...CATS].map(([k, l]) => <Stars key={k} label={l} value={score[k] ?? 0} set={n => setScore({ ...score, [k]: n })} />)}
      <label className="lbl">Would you recommend us?<select name="recommend" className="field"><option value="">Prefer not to say</option><option value="yes">Yes</option><option value="no">No</option></select></label>
      <label className="lbl">Name to show<input name="name" required minLength={2} maxLength={40} className="field" /></label>
      <label className="lbl">Your review<textarea name="comment" required minLength={10} maxLength={500} rows={3} className="field" /><span className="hint">It will be public. Do not include policy or claim numbers.</span></label>
      <div className="flex flex-wrap items-center gap-4"><button className="btn">Post review</button><button type="button" className="text-sm text-red-700 underline" onClick={remove}>Delete my review</button></div>
    </form> : <p className="box"><a className="underline" href="/">Log in</a> to write a review.</p>}
    {msg && <p role="status" className="box">{msg}</p>}
  </>;
}

const GUIDES = [["claim-rejected", "Claim rejected"], ["claim-delayed", "Claim delayed"], ["claim-documents", "Claim documents"], ["start-claim", "How to file a claim"]];

function Help() {
  const [q, setQ] = useState("");
  const all = [...FAQ.map(([h, p]) => ({ h, p, id: "faq" })), ...Object.entries(TEXT).flatMap(([id, rows]) => rows.map(([h, p]) => ({ h, p, id })))];
  const words = q.toLowerCase().split(/\s+/).filter(w => w.length > 2);
  const found = words.length ? all.filter(x => words.every(w => (x.h + " " + x.p).toLowerCase().includes(w))).slice(0, 10) : [];
  return <>
    <label className="lbl">Search for help<input type="search" className="field" value={q} onChange={e => setQ(e.target.value)} placeholder="Try: rejected, password, delete" /></label>
    {words.length > 0 && !found.length && <p className="box">Nothing found. Try one simple word, or contact us.</p>}
    {found.map(x => <a key={x.id + x.h} href={"/?page=" + x.id} className="box block"><b>{x.h}</b><p className="text-sm">{x.p}</p></a>)}
    <div className="box flex flex-wrap gap-4 underline">{GUIDES.map(([u, l]) => <a key={u} href={"/" + u + ".html"}>{l}</a>)}<a href="/?page=faq">Q&A</a><a href="/?page=contact">Contact us</a></div>
  </>;
}

function Contact() {
  const [msg, setMsg] = useState("");
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget;
    const { error } = await sb.from("messages").insert(Object.fromEntries(new FormData(form)));
    setMsg(error ? "Could not send. Check your entries and try again." : "Message received. Thank you.");
    if (!error) form.reset();
  };
  return <form onSubmit={send} className="box space-y-3">
    <label className="lbl">Your name<input name="name" required minLength={2} maxLength={60} className="field" /></label>
    <label className="lbl">Email<input name="email" type="email" required maxLength={120} className="field" /></label>
    <label className="lbl">Message<textarea name="message" required minLength={10} maxLength={2000} rows={5} className="field" /></label>
    <button className="btn">Send message</button>
    {msg && <p role="status">{msg}</p>}
  </form>;
}

export function Page({ id }: { id: string }) {
  document.title = PAGES[id] + " | ClaimMadad";
  return <div className="min-h-screen">
    <header className="bg-gradient-to-r from-slate-900 to-indigo-900 text-white"><a href="/" className="mx-auto flex max-w-3xl items-center gap-2 p-4 text-xl font-extrabold"><img src="/logo.svg" alt="" className="h-8 w-8" />ClaimMadad</a></header>
    <main className="rise mx-auto max-w-3xl space-y-4 p-4">
      {!TOPICS[id] && <h1 className="text-3xl font-extrabold">{PAGES[id]}</h1>}
      {TOPICS[id] ? <Topic id={id} /> : id === "help" ? <Help /> : id === "sitemap" ? <ul className="box space-y-2 underline"><li><a href="/">Home and login</a></li>{Object.entries(PAGES).map(([k, v]) => <li key={k}><a href={"/?page=" + k}>{v}</a></li>)}{GUIDES.map(([u, l]) => <li key={u}><a href={"/" + u + ".html"}>{l}</a></li>)}</ul> : id === "reviews" ? <Reviews /> : id === "contact" ? <Contact /> : id === "faq" ? FAQ.map(([q, a]) => <details key={q} className="box"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2">{a}</p></details>) : TEXT[id].map(([h, p]) => <section key={h} className="box"><h2 className="font-bold">{h}</h2><p className="mt-1">{p}</p></section>)}
      {["terms", "privacy", "cookies", "deletion", "rules", "security", "grievance", "copyright", "accessibility", "pricing"].includes(id) && <p className="hint">Last updated 30 December 2026.</p>}
    </main>
    <Footer />
  </div>;
}
