import { READY_AT } from "./evidence.js";

export type StageState = "done" | "open" | "locked";
export interface StageView { number: number; key: string; name: string; state: StageState; note: string }
export interface StageFacts { aboutDone: boolean; roleId?: string | null; hasPlan: boolean; ready: boolean }

/** The only place that decides which stage is open. */
export function currentStage(p: StageFacts): number {
  if (!p.aboutDone) return 1;
  if (!p.roleId) return 2;
  if (!p.hasPlan) return 3;
  return p.ready ? 5 : 4;
}

export function stageViews(p: StageFacts): StageView[] {
  const now = currentStage(p);
  const stages = [
    ["about", "About you", ""],
    ["role", "Pick a role", "Finish About you to open this."],
    ["gaps", "See your gaps", "Pick a role to open this."],
    ["learn", "Learn and build", "Make your plan to open this."],
    ["apply", "Get ready to apply", `${p.hasPlan ? "Reach" : "Make your plan and reach"} a ${READY_AT}% match score to open this.`],
  ] as const;
  return stages.map(([key, name, unlock], i) => {
    const number = i + 1;
    const state: StageState = number < now ? "done" : number === now ? "open" : "locked";
    return { number, key, name, state, note: state === "locked" ? unlock : "" };
  });
}
