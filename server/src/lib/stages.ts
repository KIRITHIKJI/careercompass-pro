export type StageState = "done" | "open" | "locked";
export interface StageView { number: number; key: string; name: string; state: StageState; note: string; comingSoon: boolean }

const STAGES = [
  { key: "about", name: "About you", unlock: "" },
  { key: "role", name: "Pick a role", unlock: "Finish About you to open this." },
  { key: "gaps", name: "See your gaps", unlock: "Pick a role to open this." },
  { key: "learn", name: "Learn and build", unlock: "See your gaps to open this." },
  { key: "apply", name: "Get ready to apply", unlock: "Finish your learning plan to open this." },
];

/** The only place that decides which stage is open. */
export function currentStage(p: { aboutDone: boolean; roleId?: string | null }): number {
  if (!p.aboutDone) return 1;
  if (!p.roleId) return 2;
  return 3; // Stages 3 to 5 are built in later steps, so nobody passes stage 3 yet.
}

export function stageViews(p: { aboutDone: boolean; roleId?: string | null }): StageView[] {
  const now = currentStage(p);
  return STAGES.map((s, i) => {
    const number = i + 1;
    const state: StageState = number < now ? "done" : number === now ? "open" : "locked";
    return { number, key: s.key, name: s.name, state, note: state === "locked" ? s.unlock : "", comingSoon: number >= 3 };
  });
}
