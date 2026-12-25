import { LEARNING } from "../data/learning.js";

export interface PlanItem { skillId: string; startWeek: number; endWeek: number; neededFor?: string }

/** Missing skills in the order asked for, with anything they depend on placed first. */
export function orderSkills(wanted: string[], covered: Set<string>): { skillId: string; neededFor?: string }[] {
  const out: { skillId: string; neededFor?: string }[] = [];
  const placed = new Set(covered);
  const visit = (id: string, neededFor?: string) => {
    if (placed.has(id)) return;
    placed.add(id);
    const { needs, needsOneOf } = LEARNING[id]!;
    needs.forEach((n) => visit(n, id));
    if (needsOneOf && !needsOneOf.some((n) => placed.has(n))) visit(wanted.find((w) => needsOneOf.includes(w)) ?? needsOneOf[0]!, id);
    out.push(neededFor && !wanted.includes(id) ? { skillId: id, neededFor } : { skillId: id });
  };
  wanted.forEach((id) => visit(id));
  return out;
}

/** Spreads skills over study weeks. A long skill runs over several weeks. */
export function buildPlan(wanted: string[], covered: Set<string>, hoursPerWeek: number): PlanItem[] {
  let used = 0;
  return orderSkills(wanted, covered).map((s) => {
    const startWeek = Math.floor(used / hoursPerWeek) + 1;
    used += LEARNING[s.skillId]!.hours;
    return { ...s, startWeek, endWeek: Math.ceil(used / hoursPerWeek) };
  });
}
