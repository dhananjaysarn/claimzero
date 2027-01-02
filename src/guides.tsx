import React, { useState } from "react";
import { DOCS, plus, ombudsman } from "./data";
import { Letter } from "./letter";
import { remind } from "./ics";

type L = "en" | "hi" | "mr";
const I = { en: 0, hi: 1, mr: 2 };
// [title, steps] in English, Hindi, Marathi
export const TOPICS: Record<string, [string, string][]> = {
  health: [["Health insurance claims", "Tell the insurer or TPA early|For cashless, ask the network hospital's insurance desk|For reimbursement, keep all bills and reports|Ask for every deduction in writing"], ["स्वास्थ्य बीमा क्लेम", "बीमा कंपनी या TPA को जल्दी बताएँ|कैशलेस के लिए नेटवर्क अस्पताल के बीमा डेस्क से पूछें|रीइम्बर्समेंट के लिए सभी बिल और रिपोर्ट रखें|हर कटौती का कारण लिखित में माँगें"], ["आरोग्य विमा क्लेम", "विमा कंपनी किंवा TPA ला लवकर कळवा|कॅशलेससाठी नेटवर्क रुग्णालयातील विमा डेस्कला विचारा|परताव्यासाठी सर्व बिले आणि रिपोर्ट जपा|प्रत्येक कपातीचे कारण लेखी मागा"]],
  motor: [["Motor insurance claims", "Make sure everyone is safe and take photos|Report theft or third-party injury to the police|Tell the insurer before starting repairs|Keep the RC, licence and repair bills"], ["वाहन बीमा क्लेम", "पहले सबकी सुरक्षा देखें और फ़ोटो लें|चोरी या तीसरे पक्ष को चोट हो तो पुलिस को बताएँ|मरम्मत से पहले बीमा कंपनी को बताएँ|RC, लाइसेंस और मरम्मत के बिल रखें"], ["वाहन विमा क्लेम", "आधी सर्वांची सुरक्षा पाहा आणि फोटो काढा|चोरी किंवा त्रयस्थ व्यक्तीला इजा असल्यास पोलिसांना कळवा|दुरुस्तीपूर्वी विमा कंपनीला कळवा|RC, लायसन्स आणि दुरुस्तीची बिले ठेवा"]],
  life: [["Life insurance claims", "Nominee informs the insurer in writing|Submit the death certificate, policy and ID proof|For maturity, send the discharge form and bank details|Keep an acknowledgement"], ["जीवन बीमा क्लेम", "नॉमिनी बीमा कंपनी को लिखित सूचना दे|मृत्यु प्रमाणपत्र, पॉलिसी और पहचान पत्र जमा करें|मैच्योरिटी के लिए डिस्चार्ज फ़ॉर्म और बैंक विवरण भेजें|रसीद ज़रूर लें"], ["जीवन विमा क्लेम", "नॉमिनीने विमा कंपनीला लेखी कळवावे|मृत्यू दाखला, पॉलिसी आणि ओळखपत्र जमा करा|मॅच्युरिटीसाठी डिस्चार्ज फॉर्म आणि बँक तपशील पाठवा|पोचपावती घ्या"]],
  rejection: [["Claim rejected", "Get the reason and policy clause in writing|Collect proof that answers that reason|Write to the Grievance Redressal Officer|Then Bima Bharosa, then the Insurance Ombudsman"], ["क्लेम रिजेक्ट हुआ", "कारण और पॉलिसी की धारा लिखित में लें|उस कारण का जवाब देने वाले सबूत जुटाएँ|शिकायत निवारण अधिकारी को लिखें|फिर बीमा भरोसा, फिर बीमा लोकपाल"], ["क्लेम नाकारला", "कारण आणि पॉलिसीतील कलम लेखी घ्या|त्या कारणाला उत्तर देणारे पुरावे गोळा करा|तक्रार निवारण अधिकाऱ्याला लिहा|नंतर विमा भरोसा, मग विमा लोकपाल"]],
  delay: [["Claim delayed", "Note the date you sent the last document|Ask in writing what is pending|Complain to the Grievance Redressal Officer|Then Bima Bharosa (155255), then the Ombudsman"], ["क्लेम में देरी", "आख़िरी दस्तावेज़ भेजने की तारीख़ लिखें|लिखित में पूछें कि क्या बाकी है|शिकायत निवारण अधिकारी से शिकायत करें|फिर बीमा भरोसा (155255), फिर लोकपाल"], ["क्लेमला उशीर", "शेवटचे कागदपत्र पाठवल्याची तारीख नोंदवा|काय बाकी आहे ते लेखी विचारा|तक्रार निवारण अधिकाऱ्याकडे तक्रार करा|नंतर विमा भरोसा (155255), मग लोकपाल"]],
  documents: [["Claim documents", "Choose your cover below|Download the checklist|Keep copies of everything|Your insurer's list is final"], ["क्लेम दस्तावेज़", "नीचे अपना बीमा चुनें|सूची डाउनलोड करें|हर चीज़ की कॉपी रखें|अंतिम सूची बीमा कंपनी की होती है"], ["क्लेम कागदपत्रे", "खाली तुमचा विमा निवडा|यादी डाउनलोड करा|प्रत्येक गोष्टीची प्रत ठेवा|अंतिम यादी विमा कंपनीची असते"]],
  process: [["Claim process", "Inform the insurer|Collect documents|File through official channels|Track replies and answer queries"], ["क्लेम प्रक्रिया", "बीमा कंपनी को सूचना दें|दस्तावेज़ जुटाएँ|आधिकारिक माध्यम से क्लेम करें|जवाब देखते रहें और सवालों का उत्तर दें"], ["क्लेम प्रक्रिया", "विमा कंपनीला कळवा|कागदपत्रे गोळा करा|अधिकृत मार्गाने क्लेम करा|उत्तरे तपासा आणि प्रश्नांना प्रतिसाद द्या"]],
};
const REASONS: [string, string, string][] = [
  ["Waiting period", "The illness or treatment was not yet covered on that date.", "Check the clause and your continuous cover dates, including any earlier ported policy."],
  ["Pre-existing disease not disclosed", "The insurer says you knew of a condition and did not declare it.", "Ask for their evidence. Share your proposal form and medical history."],
  ["Policy lapsed", "The insurer says the premium was not paid in time.", "Check payment proof and the grace period."],
  ["Excluded item", "The policy wording does not cover it.", "Compare the exact exclusion with your doctor's or surveyor's report."],
  ["Documents missing or late notice", "Something was not received or came late.", "Send the papers with proof and explain any delay."],
];
const CHECKS = ["My policy was active on the date of the event", "Any waiting period was over", "I do not see this listed under exclusions", "I informed the insurer in time", "I have the main documents"];
const LINKS = [["IRDAI", "irdai.gov.in"], ["Bima Bharosa", "bimabharosa.irdai.gov.in"], ["Insurance Ombudsman", "www.cioins.co.in"], ["LIC", "licindia.in"], ["New India Assurance", "www.newindia.co.in"], ["HDFC ERGO", "www.hdfcergo.com"], ["ICICI Lombard", "www.icicilombard.com"], ["SBI Life", "www.sbilife.co.in"], ["Star Health", "www.starhealth.in"]];

function Checklist({ first }: { first: string }) {
  const [type, setType] = useState(first);
  const download = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([`${type} claim checklist\n\n` + DOCS[type].map(d => "[ ] " + d).join("\n")], { type: "text/plain" })); a.download = type.toLowerCase() + "-claim-checklist.txt"; a.click(); };
  return <div className="box space-y-2"><h2 className="font-bold">Document checklist</h2>
    <select aria-label="Cover type" className="field" value={type} onChange={e => setType(e.target.value)}>{Object.keys(DOCS).map(t => <option key={t}>{t}</option>)}</select>
    {DOCS[type].map(d => <label key={d} className="flex gap-2"><input type="checkbox" />{d}</label>)}
    <button className="btn" onClick={download}>Download</button></div>;
}
function Eligibility() {
  const [yes, setYes] = useState<string[]>([]);
  return <div className="box space-y-2"><h2 className="font-bold">Can I claim? Quick check</h2>
    {CHECKS.map(c => <label key={c} className="flex gap-2"><input type="checkbox" checked={yes.includes(c)} onChange={() => setYes(yes.includes(c) ? yes.filter(x => x !== c) : [...yes, c])} />{c}</label>)}
    <p role="status" className="rounded-xl bg-indigo-50 p-3 text-sm">{yes.length === CHECKS.length ? "No obvious problem found. File your claim." : `Check these before or while filing: ${CHECKS.filter(c => !yes.includes(c)).join("; ")}.`} This is not a coverage decision. Do not skip filing only because of this check.</p></div>;
}
function Reason() {
  const [i, setI] = useState(0);
  return <div className="box space-y-2"><h2 className="font-bold">Understand the rejection reason</h2>
    <select aria-label="Reason" className="field" value={i} onChange={e => setI(+e.target.value)}>{REASONS.map((r, n) => <option key={r[0]} value={n}>{r[0]}</option>)}</select>
    <p><b>Means:</b> {REASONS[i][1]}</p><p><b>Do:</b> {REASONS[i][2]}</p></div>;
}
function Delay() {
  const [date, setDate] = useState("");
  return <div className="box space-y-2"><h2 className="font-bold">Escalation dates</h2>
    <label className="lbl">Date you complained to the insurer<input type="date" className="field" value={date} onChange={e => setDate(e.target.value)} /></label>
    {date && <p className="rounded-xl bg-indigo-50 p-3 text-sm">No reply by {plus(date, 30)}? You can go to the Insurance Ombudsman until about {ombudsman("silent", date).until}. Bima Bharosa can be used before that.</p>}
    {date && <button className="chip" onClick={() => remind("Insurer reply due: escalate if none", plus(date, 30))}>🔔 Remind me</button>}</div>;
}

export function Topic({ id }: { id: string }) {
  const [lang, setLang] = useState<L>(() => { try { const v = localStorage.getItem("lang"); return v === "hi" || v === "mr" ? v : "en"; } catch { return "en"; } });
  const pick = (l: L) => { setLang(l); try { localStorage.setItem("lang", l); } catch {} };
  const [title, steps] = TOPICS[id][I[lang]];
  return <div lang={lang} className="space-y-4">
    <div className="flex gap-2">{([["en", "English"], ["hi", "हिन्दी"], ["mr", "मराठी"]] as const).map(([k, v]) => <button key={k} aria-pressed={lang === k} onClick={() => pick(k)} className={"chip " + (lang === k ? "chip-on" : "")}>{v}</button>)}</div>
    <h1 className="text-3xl font-extrabold">{title}</h1>
    <ol className="box list-decimal space-y-2 pl-9">{steps.split("|").map(s => <li key={s}>{s}</li>)}</ol>
    {lang !== "en" && <p className="hint">The tools below are in English for now.</p>}
    {id === "documents" && <Checklist first="Health" />}
    {["health", "motor", "life"].includes(id) && <><Eligibility /><Checklist first={id[0].toUpperCase() + id.slice(1)} /></>}
    {id === "process" && <Eligibility />}
    {id === "rejection" && <><Reason /><Letter /></>}
    {id === "delay" && <><Delay /><Letter /></>}
    <div className="box flex flex-wrap gap-4 text-sm underline"><b>Official sites:</b>{LINKS.map(([n, u]) => <a key={n} href={"https://" + u} target="_blank" rel="noreferrer">{n}</a>)}<a href="/">Track my claim</a></div>
  </div>;
}
