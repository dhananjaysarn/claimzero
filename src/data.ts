export type Policy = { id: string; insurer: string; type: string; sumInsured: number; deductible: number; copay: number; endDate?: string };
export type Claim = { id: string; policyId: string; date: string; status: string; docs: string[]; amount?: number; incident?: string };
export const STATUSES = ["Preparing", "Filed with insurer", "Insurer asked for documents", "Approved by insurer", "Rejected by insurer", "Settled"];
// General checklists. The policy wording and the insurer's claim form decide the real list.
export const DOCS: Record<string, string[]> = {
  Health: ["Claim form", "ID proof", "Discharge summary", "Itemised bills and receipts", "Prescriptions and reports", "Cancelled cheque"],
  Life: ["Claim form", "Policy document", "Death certificate", "Nominee ID proof", "Nominee bank details", "Medical or police records, if asked"],
  Motor: ["Claim form", "RC copy", "Driving licence", "FIR, if theft or third party", "Repair estimate and bills", "Damage photos"],
  Travel: ["Claim form", "Passport and visa", "Tickets and boarding passes", "Proof of loss or delay", "Medical bills, if any"],
  Home: ["Claim form", "Proof of ownership", "Damage photos", "Repair estimate", "FIR or fire report, if relevant"],
};
export const STEPS = ["Tell your insurer or TPA as soon as possible, within the time in your policy.", "Collect the documents below and keep copies.", "File only through the insurer's official website, app, branch or TPA.", "Save the claim number and every reply."];

export function estimate(bill: number, excluded: number, p: Pick<Policy, "deductible" | "copay" | "sumInsured">) {
  const base = Math.max(0, bill - excluded - p.deductible), share = base * p.copay / 100;
  return { share, est: Math.min(base - share, p.sumInsured) };
}
export const plus = (d: string, days: number, years = 0) => { const x = new Date(d); x.setUTCFullYear(x.getUTCFullYear() + years); x.setUTCDate(x.getUTCDate() + days); return x.toISOString().slice(0, 10); };
export function ombudsman(kind: "rejected" | "silent", date: string) {
  const from = kind === "rejected" ? date : plus(date, 30);
  return { from, until: plus(from, 0, 1) };
}
