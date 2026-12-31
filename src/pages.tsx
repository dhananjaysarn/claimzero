import React, { useEffect, useState } from "react";
import { sb } from "./supabase";

export const PAGES: Record<string, string> = { about: "About us", guide: "Guide", faq: "Q&A", reviews: "Reviews", contact: "Contact us", terms: "Terms", privacy: "Privacy", legal: "Legal" };
export const Footer = () => <footer className="mx-auto flex max-w-3xl flex-wrap justify-center gap-4 p-6 text-sm underline">{Object.entries(PAGES).map(([k, v]) => <a key={k} href={"/?page=" + k}>{v}</a>)}</footer>;

const TEXT: Record<string, [string, string][]> = {
  about: [["What we do", "ClaimMadad helps people in India understand insurance claims, prepare papers, write complaints and keep track of progress."], ["What we are not", "We are not an insurer, broker, agent or government service. We do not approve claims or promise money."], ["Status", "This is an early-stage project. Tell us what would help you through the Contact page."]],
  guide: [["1. Add your policy", "Sign up, open My policies and enter the insurer, cover type and sum insured."], ["2. Start a claim", "Tell your insurer quickly, then tick off documents and upload copies."], ["3. Track it", "Update the status as your insurer replies."], ["4. If it goes wrong", "Use Claim rejected? to get dates, steps and a complaint letter."]],
  terms: [["Using the service", "Use ClaimMadad only for your own lawful claims, with accurate information. Keep your password safe."], ["No guarantee", "Guidance, estimates and dates may be wrong or out of date. Your policy wording, your insurer and official authorities decide."], ["Your content", "You own what you upload. Do not upload anything you have no right to share."], ["Changes and closure", "We may change or stop the service, or remove abusive accounts and reviews. You can delete your account any time. Indian law applies."]],
  privacy: [["What we collect", "Email, policy details, claim notes, documents you upload, reviews and contact messages."], ["Why", "Only to run the service and reply to you. We do not sell your data."], ["Where", "Data is stored with Supabase in Mumbai. The site is hosted by Vercel and news is fetched through Render, which process technical data such as IP addresses."], ["Your choices", "Download or delete your data from Account. For anything else, including removing a contact message, use Contact us."]],
  legal: [["Not legal or financial advice", "Information here is general. Consult a qualified professional for your case."], ["No affiliation", "ClaimMadad is not connected with IRDAI, the Insurance Ombudsman or any insurer. Their names belong to them."], ["News", "Headlines and links belong to their publishers and are not verified by us."]],
};
const FAQ: [string, string][] = [["Is it free?", "Yes, it is currently free."], ["Do you file my claim?", "No. You file with your insurer through its official channels. We help you prepare and track."], ["My claim was rejected. What now?", "Ask for written reasons, complain to the insurer's Grievance Redressal Officer, then use Bima Bharosa or the Insurance Ombudsman."], ["Is my data safe?", "Each account can read only its own records. You can turn on 2FA. No online service is risk free."], ["Is the estimate final?", "No. Only your insurer decides the amount."], ["I forgot my password.", "Use Forgot password on the login screen."]];

type Review = { name: string; rating: number; comment: string };
const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

function Reviews() {
  const [list, setList] = useState<Review[] | null>(null); const [logged, setLogged] = useState(false);
  const [rating, setRating] = useState(0); const [msg, setMsg] = useState("");
  useEffect(() => {
    sb.from("reviews").select("name,rating,comment").eq("approved", true).order("created_at", { ascending: false }).limit(100).then(r => { setList(r.data ?? []); if (r.error) setMsg("Could not load reviews."); });
    sb.auth.getSession().then(r => setLogged(!!r.data.session));
  }, []);
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget;
    if (!rating) return setMsg("Choose a star rating.");
    const { name, comment } = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const { error } = await sb.from("reviews").insert({ name: name.trim(), rating, comment: comment.trim() });
    setMsg(!error ? "Thank you. Your review appears after a check." : error.code === "23505" ? "You have already posted a review." : "Could not send. Check your entries.");
    if (!error) form.reset();
  };
  return <>
    {list?.length ? <p className="box text-lg font-bold">{(list.reduce((a, r) => a + r.rating, 0) / list.length).toFixed(1)} out of 5 from {list.length} review(s)</p> : list && <p className="box">No reviews yet. Be the first.</p>}
    {list?.map((r, i) => <div key={i} className="box"><p className="text-amber-500" aria-label={r.rating + " out of 5"}>{stars(r.rating)}</p><p>{r.comment}</p><b className="text-sm">{r.name}</b></div>)}
    {logged ? <form onSubmit={send} className="box space-y-3">
      <div role="group" aria-label="Your rating">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-label={n + " stars"} aria-pressed={rating === n} className="text-3xl text-amber-500" onClick={() => setRating(n)}>{n <= rating ? "★" : "☆"}</button>)}</div>
      <label className="lbl">Name to show<input name="name" required minLength={2} maxLength={40} className="field" /></label>
      <label className="lbl">Your review<textarea name="comment" required minLength={10} maxLength={500} rows={3} className="field" /><span className="hint">It will be public. Do not include policy or claim numbers.</span></label>
      <button className="btn">Post review</button>
    </form> : <p className="box"><a className="underline" href="/">Log in</a> to write a review.</p>}
    {msg && <p role="status" className="box">{msg}</p>}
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
      <h1 className="text-3xl font-extrabold">{PAGES[id]}</h1>
      {id === "reviews" ? <Reviews /> : id === "contact" ? <Contact /> : id === "faq" ? FAQ.map(([q, a]) => <details key={q} className="box"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2">{a}</p></details>) : TEXT[id].map(([h, p]) => <section key={h} className="box"><h2 className="font-bold">{h}</h2><p className="mt-1">{p}</p></section>)}
      {(id === "terms" || id === "privacy") && <p className="hint">Last updated 30 December 2026.</p>}
    </main>
    <Footer />
  </div>;
}
