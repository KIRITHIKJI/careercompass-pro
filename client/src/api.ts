export interface User { name: string; email: string }
export interface Named { id: string; name: string }
export interface Role extends Named { summary: string }
export interface Stage { number: number; key: string; name: string; state: "done" | "open" | "locked"; note: string }
export interface Task extends Named { count: number; neededFor: string | null; startWeek: number; endWeek: number; link: string; source: string; hours: number; task: string }
export interface Plan {
  week: number | null;
  thisWeek: Task[];
  later: (Named & { startWeek: number; endWeek: number })[];
  finished: (Named & { link: string })[];
  outdated: boolean;
}
export interface Gaps {
  total: number;
  needed: number;
  skills: (Named & { count: number; percent: number | null; have: boolean })[];
  mine: { id: string; title: string; company: string }[];
}
export interface Evidence { id: string; title: string; company: string; link: string | null; sentence: string; via: string | null }
export interface Answers { year: string; experience: string; interest: string; hoursPerWeek: number }
export interface PathData {
  currentStage: number;
  stages: Stage[];
  startedWith: "resume" | "scratch" | null;
  answers: Answers | null;
  hoursPerWeek: number | null;
  suggestions: { roleId: string; reason: string }[];
  role: Role | null;
  skills: (Named & { status: "learning" | "proven"; source: string })[];
  resumeSkills: Named[];
  nextSkills: Named[];
  postings: { total: number; enough: number };
  matchScore: number | null;
  plan: Plan | null;
}
export interface Catalog { skills: Named[]; roles: Role[] }

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T>(method: string, url: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api${url}`, {
      method,
      headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "We can't reach the server. Check your internet connection and try again.");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    if (res.status === 401 && !url.startsWith("/auth/")) window.dispatchEvent(new Event("signed-out"));
    throw new ApiError(res.status, data?.error?.message ?? "The server didn't answer properly. Please try again in a moment.");
  }
  return data as T;
}

export const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
