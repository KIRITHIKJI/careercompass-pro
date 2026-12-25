import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import multer from "multer";
import type { Types } from "mongoose";
import { z } from "zod";
import { Progress, type ProgressDoc } from "../models.js";
import { requireUser } from "../auth.js";
import { SKILLS, SKILL_IDS } from "../data/skills.js";
import { ROLES, ROLE_IDS } from "../data/roles.js";
import { currentStage, stageViews } from "../lib/stages.js";
import { suggestRoles, type ScratchAnswers } from "../lib/suggestRoles.js";
import { matchSkills } from "../lib/matchSkills.js";
import { readResume } from "../lib/readResume.js";
import { HttpError } from "../lib/httpError.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

const scratchBody = z.strictObject({
  year: z.enum(["1", "2", "3", "4", "graduated"]),
  experience: z.enum(["none", "little", "some"]),
  interest: z.enum(["visual", "logic", "data", "systems", "unsure"]),
  hoursPerWeek: z.number().int().min(1).max(60),
});
const skillsBody = z.strictObject({
  skillIds: z.array(z.string()).max(SKILLS.length)
    .refine((ids) => ids.every((id) => SKILL_IDS.has(id)), "Choose skills from the list."),
});
const roleBody = z.strictObject({ roleId: z.string().refine((id) => ROLE_IDS.includes(id), "Choose a role from the list.") });

const nameOf = new Map(SKILLS.map((s) => [s.id, s.name]));
const named = (id: string) => ({ id, name: nameOf.get(id) ?? id });

function view(p: ProgressDoc) {
  const role = ROLES.find((r) => r.id === p.roleId);
  const have = new Set(p.skills.map((s) => s.skillId));
  return {
    currentStage: currentStage(p),
    stages: stageViews(p),
    startedWith: p.startedWith ?? null,
    answers: p.answers ?? null,
    suggestions: p.startedWith === "scratch" && p.answers ? suggestRoles(p.answers as ScratchAnswers) : [],
    role: role ? { id: role.id, name: role.name, summary: role.summary } : null,
    skills: p.skills.map((s) => ({ ...named(s.skillId), status: s.status, source: s.source })),
    // Never the full list of what is missing: only the first three.
    nextSkills: role ? role.starterSkills.filter((id) => !have.has(id)).slice(0, 3).map(named) : [],
  };
}

export function pathRoutes() {
  const r = Router();
  r.use(requireUser);

  const mine = async (userId: Types.ObjectId): Promise<ProgressDoc> => {
    const p = await Progress.findOneAndUpdate({ userId }, { $setOnInsert: { userId } }, { upsert: true, returnDocument: "after" });
    return p as ProgressDoc;
  };
  const uploadLimit = rateLimit({
    windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
    keyGenerator: (_req, res) => String(res.locals.userId),
    message: { error: { code: "too_many", message: "That's a lot of uploads. Please wait 15 minutes and try again." } },
  });

  r.get("/path", async (_req, res) => { res.json(view(await mine(res.locals.userId))); });

  r.get("/catalog", (_req, res) => {
    res.json({ skills: SKILLS.map((s) => named(s.id)), roles: ROLES.map(({ id, name, summary }) => ({ id, name, summary })) });
  });

  // Reads the resume and returns what was found. Saves nothing: the student confirms first.
  r.post("/path/resume", uploadLimit, upload.single("resume"), async (req, res) => {
    if (!req.file) throw new HttpError(400, "no_file", "Choose a file to upload.");
    const text = await readResume(req.file.buffer);
    res.json({ found: matchSkills(text).map(named) });
  });

  r.put("/path/about/resume", async (req, res) => {
    const { skillIds } = skillsBody.parse(req.body);
    const p = await mine(res.locals.userId);
    const old = new Map(p.skills.map((s) => [s.skillId, s]));
    const chosen = new Set(skillIds);
    // Proven skills are kept even if left unticked.
    const kept = p.skills.filter((s) => s.status === "proven" && !chosen.has(s.skillId));
    p.set("skills", [...kept, ...[...chosen].map((id) => old.get(id) ?? { skillId: id, status: "learning", source: "resume" })]);
    p.startedWith = "resume";
    p.aboutDone = true;
    await p.save();
    res.json(view(p));
  });

  r.put("/path/about/scratch", async (req, res) => {
    const answers = scratchBody.parse(req.body);
    const p = await mine(res.locals.userId);
    p.set("answers", answers);
    p.startedWith = "scratch";
    p.aboutDone = true;
    await p.save();
    res.json(view(p));
  });

  r.put("/path/role", async (req, res) => {
    const { roleId } = roleBody.parse(req.body);
    const p = await mine(res.locals.userId);
    if (currentStage(p) < 2) throw new HttpError(403, "stage_locked", "Finish About you to open this.");
    p.roleId = roleId;
    await p.save();
    res.json(view(p));
  });
  return r;
}
