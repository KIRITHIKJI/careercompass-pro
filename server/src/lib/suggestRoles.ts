import type { Interest } from "../data/roles.js";

export interface ScratchAnswers {
  year: "1" | "2" | "3" | "4" | "graduated";
  experience: "none" | "little" | "some";
  interest: Interest;
  hoursPerWeek: number;
}

export interface Suggestion { roleId: string; reason: string }

// Fixed rules, best fit first. No AI and no statistics.
const BY_INTEREST: Record<Interest, Suggestion[]> = {
  visual: [
    { roleId: "frontend", reason: "You like what people see, and this role builds exactly that." },
    { roleId: "fullstack", reason: "You would still build screens, and learn what sits behind them too." },
  ],
  logic: [
    { roleId: "backend", reason: "You like the logic behind things, and this role is mostly logic." },
    { roleId: "fullstack", reason: "You would write the logic and also see it working on screen." },
  ],
  data: [
    { roleId: "data-analyst", reason: "You like data, and this role answers real questions with it." },
    { roleId: "backend", reason: "Backend work involves storing and moving data every day." },
  ],
  systems: [
    { roleId: "cloud-devops", reason: "You like keeping systems running, which is this role's main job." },
    { roleId: "backend", reason: "You would build the services that need to stay running." },
  ],
  unsure: [
    { roleId: "frontend", reason: "You see results on screen quickly, so it is easy to tell if you enjoy it." },
    { roleId: "data-analyst", reason: "You can begin with spreadsheets before writing much code." },
    { roleId: "fullstack", reason: "It covers a bit of everything, so you can find what you like." },
  ],
};

export function suggestRoles(a: ScratchAnswers): Suggestion[] {
  const list = BY_INTEREST[a.interest].map((s) => ({ ...s }));
  // With no coding yet and little time, put the gentler start first when unsure.
  if (a.interest === "unsure" && a.experience === "none" && a.hoursPerWeek < 5) {
    list.sort((x, y) => Number(y.roleId === "data-analyst") - Number(x.roleId === "data-analyst"));
  }
  const first = list[0];
  if (first) {
    if (a.experience === "none") first.reason += " You can start with no coding experience.";
    if (a.experience === "some") first.reason += " Your coding experience gives you a head start.";
  }
  return list.slice(0, 3);
}
