import type { Types } from "mongoose";
import { Posting, Progress, type ProgressDoc } from "./models.js";
import { SKILLS, withImplied } from "./data/skills.js";
import { ROLES } from "./data/roles.js";
import { LEARNING } from "./data/learning.js";
import { countDemand, ENOUGH, matchScore, READY_AT, type Demand } from "./lib/evidence.js";
import { buildPlan, orderSkills } from "./lib/plan.js";
import { currentStage, stageViews } from "./lib/stages.js";
import { suggestRoles, type ScratchAnswers } from "./lib/suggestRoles.js";

const nameOf = new Map(SKILLS.map((s) => [s.id, s.name]));
export const named = (id: string) => ({ id, name: nameOf.get(id) ?? id });

export async function findProgress(userId: Types.ObjectId): Promise<ProgressDoc> {
  const p = await Progress.findOneAndUpdate({ userId }, { $setOnInsert: { userId } }, { upsert: true, returnDocument: "after" });
  return p as ProgressDoc;
}

/** Everything the student has, from their resume or finished tasks, with implied skills. */
export const coveredBy = (p: ProgressDoc) =>
  new Set(withImplied([...p.skills.map((s) => s.skillId), ...p.finished.map((f) => f.skillId)]));

export async function demandFor(roleId: string): Promise<Demand> {
  const role = ROLES.find((r) => r.id === roleId)!;
  return countDemand(await Posting.find({ roleId }).select("skills").lean(), role.starterSkills);
}

// Accounts made before resume students were asked have hours only in their answers, or not at all.
export const hoursOf = (p: ProgressDoc) => p.hoursPerWeek ?? p.answers?.hoursPerWeek ?? null;

/** Builds the plan from today's postings. Finished tasks are stored elsewhere and stay. */
export async function remakePlan(p: ProgressDoc) {
  const hours = hoursOf(p)!;
  const demand = await demandFor(p.roleId!);
  p.set("plan", { hoursPerWeek: hours, items: buildPlan(demand.order, coveredBy(p), hours) });
}

/** Unfinished plan items, and the week the student is on: the week of the first unfinished one. */
export function openWork(p: ProgressDoc) {
  const covered = coveredBy(p);
  const left = (p.plan?.items ?? []).filter((i) => !covered.has(i.skillId!));
  const week = left[0]?.startWeek ?? null;
  return { left, week, now: left.filter((i) => i.startWeek === week), later: left.filter((i) => i.startWeek !== week) };
}

export async function pathView(p: ProgressDoc) {
  const role = ROLES.find((r) => r.id === p.roleId);
  const covered = coveredBy(p);
  const demand = role ? await demandFor(role.id) : null;
  const score = demand ? matchScore(demand, covered) : null;

  if (role && score !== null && score >= READY_AT && !p.readyRoles.includes(role.id)) p.readyRoles.push(role.id);
  if (p.isModified()) await p.save();

  const facts = { aboutDone: p.aboutDone, roleId: p.roleId, hasPlan: Boolean(p.plan), ready: Boolean(role && p.readyRoles.includes(role.id)) };
  const order = demand ? orderSkills(demand.order, covered) : [];
  const work = openWork(p);
  const finished = new Map(p.finished.map((f) => [f.skillId, f.link]));
  const why = (i: { skillId?: string | null; neededFor?: string | null }) => ({
    count: demand?.counts.get(i.skillId!) ?? 0, neededFor: i.neededFor ? named(i.neededFor).name : null,
  });

  return {
    currentStage: currentStage(facts),
    stages: stageViews(facts),
    startedWith: p.startedWith ?? null,
    answers: p.answers ?? null,
    hoursPerWeek: hoursOf(p),
    suggestions: p.startedWith === "scratch" && p.answers ? suggestRoles(p.answers as ScratchAnswers) : [],
    role: role ? { id: role.id, name: role.name, summary: role.summary } : null,
    resumeSkills: p.skills.map((s) => named(s.skillId)),
    skills: [
      ...p.skills.map((s) => ({ ...named(s.skillId), status: s.status, source: finished.has(s.skillId) ? "plan" : "resume" })),
      ...p.finished.filter((f) => !p.skills.some((s) => s.skillId === f.skillId)).map((f) => ({ ...named(f.skillId), status: "learning", source: "plan" })),
    ],
    // Never the full list of what is missing: only the first three.
    nextSkills: order.slice(0, 3).map((s) => named(s.skillId)),
    postings: { total: demand?.total ?? 0, enough: ENOUGH },
    matchScore: score,
    plan: p.plan ? {
      week: work.week,
      thisWeek: work.now.map((i) => {
        const l = LEARNING[i.skillId!]!;
        return { ...named(i.skillId!), ...why(i), startWeek: i.startWeek, endWeek: i.endWeek, link: l.link, source: l.source, hours: l.hours, task: l.task };
      }),
      later: work.later.map((i) => ({ ...named(i.skillId!), startWeek: i.startWeek, endWeek: i.endWeek })),
      finished: p.finished.map((f) => ({ ...named(f.skillId), link: f.link })),
      outdated: p.plan.hoursPerWeek !== hoursOf(p) || work.left.map((i) => i.skillId).join() !== order.map((s) => s.skillId).join(),
    } : null,
  };
}
