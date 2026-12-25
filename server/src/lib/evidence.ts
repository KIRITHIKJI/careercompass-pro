import { SKILLS } from "../data/skills.js";

export const ENOUGH = 10; // postings needed before we show percentages or a match score
export const READY_AT = 60; // match score that opens stage 5

export interface Demand { total: number; order: string[]; counts: Map<string, number> }

/** Counts postings per skill, most asked for first. Until there are enough, our starter skills fill in behind. */
export function countDemand(postings: { skills: string[] }[], starter: string[]): Demand {
  const counts = new Map<string, number>();
  for (const p of postings) for (const id of new Set(p.skills)) counts.set(id, (counts.get(id) ?? 0) + 1);
  const place = (id: string) => { const i = starter.indexOf(id); return i < 0 ? starter.length + SKILLS.findIndex((s) => s.id === id) : i; };
  const order = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)! || place(a) - place(b));
  if (postings.length < ENOUGH) order.push(...starter.filter((id) => !counts.has(id)));
  return { total: postings.length, order, counts };
}

/** Share of all skill mentions the student covers, rounded down. Null until there are enough postings. */
export function matchScore(d: Demand, covered: Set<string>): number | null {
  if (d.total < ENOUGH) return null;
  let all = 0, have = 0;
  for (const [id, n] of d.counts) { all += n; if (covered.has(id)) have += n; }
  return all ? Math.floor((have * 100) / all) : null;
}
