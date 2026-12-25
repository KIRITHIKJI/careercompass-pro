import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import multer from "multer";
import { z } from "zod";
import { findProgress, named, pathView, remakePlan } from "../progress.js";
import { evidenceRoutes } from "./evidence.js";
import { requireUser } from "../auth.js";
import { SKILLS, SKILL_IDS } from "../data/skills.js";
import { ROLES, ROLE_IDS } from "../data/roles.js";
import { matchSkills } from "../lib/matchSkills.js";
import { readResume } from "../lib/readResume.js";
import { HttpError } from "../lib/httpError.js";
import { hoursPerWeek } from "../lib/fields.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

const scratchBody = z.strictObject({
  year: z.enum(["1", "2", "3", "4", "graduated"]),
  experience: z.enum(["none", "little", "some"]),
  interest: z.enum(["visual", "logic", "data", "systems", "unsure"]),
  hoursPerWeek,
});
const skillsBody = z.strictObject({
  hoursPerWeek,
  skillIds: z.array(z.string()).max(SKILLS.length)
    .refine((ids) => ids.every((id) => SKILL_IDS.has(id)), "Choose skills from the list."),
});
const roleBody = z.strictObject({ roleId: z.string().refine((id) => ROLE_IDS.includes(id), "Choose a role from the list.") });

export function pathRoutes() {
  const r = Router();
  r.use(requireUser);

  const uploadLimit = rateLimit({
    windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
    keyGenerator: (_req, res) => String(res.locals.userId),
    message: { error: { code: "too_many", message: "That's a lot of uploads. Please wait 15 minutes and try again." } },
  });

  r.get("/path", async (_req, res) => { res.json(await pathView(await findProgress(res.locals.userId))); });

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
    const { skillIds, hoursPerWeek } = skillsBody.parse(req.body);
    const p = await findProgress(res.locals.userId);
    const old = new Map(p.skills.map((s) => [s.skillId, s]));
    const chosen = new Set(skillIds);
    // Proven skills are kept even if left unticked.
    const kept = p.skills.filter((s) => s.status === "proven" && !chosen.has(s.skillId));
    p.set("skills", [...kept, ...[...chosen].map((id) => old.get(id) ?? { skillId: id, status: "learning", source: "resume" })]);
    p.hoursPerWeek = hoursPerWeek;
    p.startedWith = "resume";
    p.aboutDone = true;
    await p.save();
    res.json(await pathView(p));
  });

  r.put("/path/about/scratch", async (req, res) => {
    const answers = scratchBody.parse(req.body);
    const p = await findProgress(res.locals.userId);
    p.set("answers", answers);
    p.hoursPerWeek = answers.hoursPerWeek;
    p.startedWith = "scratch";
    p.aboutDone = true;
    await p.save();
    res.json(await pathView(p));
  });

  r.put("/path/role", async (req, res) => {
    const { roleId } = roleBody.parse(req.body);
    const p = await findProgress(res.locals.userId);
    if (!p.aboutDone) throw new HttpError(403, "stage_locked", "Finish About you to open this.");
    const changed = p.roleId !== roleId;
    p.roleId = roleId;
    if (changed && p.plan) await remakePlan(p);
    await p.save();
    res.json(await pathView(p));
  });
  r.use("/path", evidenceRoutes());
  return r;
}
