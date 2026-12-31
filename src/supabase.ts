import { createClient } from "@supabase/supabase-js";
import type { Policy, Claim } from "./data";
// The publishable key is meant to be public. Row level security protects the data.
export const sb = createClient("https://wzjuapurvmnbrphaxiln.supabase.co", "sb_publishable_9YsTuXmqooWRy7EfImPF7Q_qGjA7PCJ");
export type DB = { policies: Policy[]; claims: Claim[] };
const ok = <T extends { error: any }>(r: T) => { if (r.error) throw new Error(r.error.message); return r; };

const pRow = (p: Policy) => ({ id: p.id, insurer: p.insurer, type: p.type, sum_insured: p.sumInsured, deductible: p.deductible, copay: p.copay, end_date: p.endDate || null });
const cRow = (c: Claim) => ({ id: c.id, policy_id: c.policyId, date: c.date, status: c.status, docs: c.docs, amount: c.amount ?? null, incident: c.incident || null });

export async function load(): Promise<DB> {
  const [p, c] = await Promise.all([sb.from("policies").select("*"), sb.from("claims").select("*").order("date")]);
  return {
    policies: ok(p).data!.map((r: any) => ({ id: r.id, insurer: r.insurer, type: r.type, sumInsured: +r.sum_insured, deductible: +r.deductible, copay: +r.copay, endDate: r.end_date ?? "" })),
    claims: ok(c).data!.map((r: any) => ({ id: r.id, policyId: r.policy_id, date: r.date, status: r.status, docs: r.docs, amount: r.amount ?? undefined, incident: r.incident ?? "" })),
  };
}

export async function folder(claimId: string) { return `${(await sb.auth.getSession()).data.session!.user.id}/${claimId}`; }
export async function removeFiles(claimId: string) {
  const dir = await folder(claimId);
  const { data } = ok(await sb.storage.from("docs").list(dir));
  if (data?.length) ok(await sb.storage.from("docs").remove(data.map(f => `${dir}/${f.name}`)));
}

// Writes only the rows that changed, one save at a time so older edits cannot overwrite newer ones
let queue: Promise<unknown> = Promise.resolve();
export function sync(prev: DB, next: DB) {
  const run = async () => {
    for (const p of next.policies) if (prev.policies.find(x => x.id === p.id) !== p) ok(await sb.from("policies").upsert(pRow(p)));
    for (const c of prev.claims) if (!next.claims.some(x => x.id === c.id)) { await removeFiles(c.id); ok(await sb.from("claims").delete().eq("id", c.id)); }
    for (const p of prev.policies) if (!next.policies.some(x => x.id === p.id)) ok(await sb.from("policies").delete().eq("id", p.id));
    for (const c of next.claims) if (prev.claims.find(x => x.id === c.id) !== c) ok(await sb.from("claims").upsert(cRow(c)));
  };
  const result = queue.then(run);
  queue = result.catch(() => {});
  return result;
}
