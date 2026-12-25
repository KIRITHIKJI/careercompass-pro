import { Router } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { Posting, Progress, type ProgressDoc } from "../models.js";
import { coveredBy, demandFor, findProgress, hoursOf, named, openWork, pathView, remakePlan } from "../progress.js";
import { SKILL_IDS } from "../data/skills.js";
import { ENOUGH } from "../lib/evidence.js";
import { fingerprint, postingSkills, removeContacts, sentenceFor } from "../lib/postings.js";
import { hoursPerWeek, webLink } from "../lib/fields.js";
import { HttpError } from "../lib/httpError.js";

const DAILY_LIMIT = 20;
const postingBody = z.strictObject({
  title: z.string().trim().min(2, "Enter the job title.").max(150),
  company: z.string().trim().min(1, "Enter the company name.").max(150),
  link: z.union([z.literal("").transform(() => undefined), webLink]).optional(),
  text: z.string().trim().min(300, "Paste the full posting. It needs at least 300 characters.").max(20000, "This is too long. Paste just the one job posting."),
});
const planBody = z.strictObject({ hoursPerWeek: hoursPerWeek.optional() });
const taskBody = z.strictObject({ link: webLink });

const needRole = (p: ProgressDoc) => {
  if (!p.aboutDone || !p.roleId) throw new HttpError(403, "stage_locked", "Pick a role to open this.");
  return p.roleId;
};
const needPlan = (p: ProgressDoc) => {
  needRole(p);
  if (!p.plan) throw new HttpError(403, "stage_locked", "Make your plan to open this.");
};
const indiaDay = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

async function gapsView(p: ProgressDoc) {
  const roleId = needRole(p);
  const [demand, mine] = await Promise.all([
    demandFor(roleId),
    Posting.find({ roleId, addedBy: p.userId }).sort({ _id: -1 }).select("title company").lean(),
  ]);
  const covered = coveredBy(p);
  return {
    total: demand.total,
    needed: Math.max(0, ENOUGH - demand.total),
    skills: demand.order.map((id) => {
      const count = demand.counts.get(id) ?? 0;
      return { ...named(id), count, percent: demand.total >= ENOUGH ? Math.round((count * 100) / demand.total) : null, have: covered.has(id) };
    }),
    mine: mine.map((m) => ({ id: String(m._id), title: m.title, company: m.company })),
  };
}

export function evidenceRoutes() {
  const r = Router();

  r.get("/gaps", async (_req, res) => { res.json(await gapsView(await findProgress(res.locals.userId))); });

  r.get("/gaps/:skillId", async (req, res) => {
    const { skillId } = req.params;
    if (!SKILL_IDS.has(skillId)) throw new HttpError(404, "not_found", "Not found.");
    const roleId = needRole(await findProgress(res.locals.userId));
    const list = await Posting.find({ roleId, skills: skillId }).sort({ _id: -1 }).select("title company link text").lean();
    res.json({
      postings: list.map((x) => {
        const found = sentenceFor(x.text, skillId);
        return { id: String(x._id), title: x.title, company: x.company, link: x.link ?? null, sentence: found?.sentence ?? "", via: found?.via ? named(found.via).name : null };
      }),
    });
  });

  r.post("/postings", async (req, res) => {
    const body = postingBody.parse(req.body);
    const userId = res.locals.userId;
    const p = await findProgress(userId);
    const roleId = needRole(p);
    const text = removeContacts(body.text);
    const skills = postingSkills(text);
    if (skills.length < 2) throw new HttpError(422, "few_skills", "We found fewer than 2 skills we know in this text. Paste the full posting, including the requirements.");
    if (body.link && /@|%40/.test(body.link)) throw new HttpError(400, "invalid", "This link seems to contain an email address. Use another link or leave it empty.");

    const duplicate = new HttpError(409, "duplicate", "This posting has already been added for this role.");
    const textHash = fingerprint(text);
    if (await Posting.exists({ roleId, $or: [{ textHash }, ...(body.link ? [{ link: body.link }] : [])] })) throw duplicate;

    // Take one of today's places first, in one step, so quick double requests can't pass the limit.
    const day = indiaDay();
    await Progress.updateOne({ userId, postingDay: { $ne: day } }, { $set: { postingDay: day, postingCount: 0 } });
    const place = await Progress.updateOne({ userId, postingDay: day, postingCount: { $lt: DAILY_LIMIT } }, { $inc: { postingCount: 1 } });
    if (!place.modifiedCount) throw new HttpError(429, "daily_limit", `You can add ${DAILY_LIMIT} postings a day. Please come back tomorrow.`);
    try {
      await Posting.create({ roleId, title: removeContacts(body.title), company: removeContacts(body.company), link: body.link, text, textHash, skills, addedBy: userId });
    } catch (e) {
      await Progress.updateOne({ userId, postingDay: day }, { $inc: { postingCount: -1 } });
      if ((e as { code?: number }).code === 11000) throw duplicate;
      throw e;
    }
    const fresh = await findProgress(userId);
    res.status(201).json({ path: await pathView(fresh), gaps: await gapsView(fresh), found: skills.map(named) });
  });

  r.delete("/postings/:id", async (req, res) => {
    const missing = new HttpError(404, "not_found", "We couldn't find that posting among the ones you added.");
    if (!isValidObjectId(req.params.id)) throw missing;
    const gone = await Posting.deleteOne({ _id: req.params.id, addedBy: res.locals.userId });
    if (!gone.deletedCount) throw missing;
    const p = await findProgress(res.locals.userId);
    res.json({ path: await pathView(p), gaps: await gapsView(p) });
  });

  // Makes the plan the first time, and remakes it for "Update my plan".
  r.post("/plan", async (req, res) => {
    const body = planBody.parse(req.body ?? {});
    const p = await findProgress(res.locals.userId);
    needRole(p);
    if (body.hoursPerWeek) p.hoursPerWeek = body.hoursPerWeek;
    if (!hoursOf(p)) throw new HttpError(400, "hours_needed", "Tell us your free hours per week first.");
    await remakePlan(p);
    res.json(await pathView(p));
  });

  r.put("/tasks/:skillId", async (req, res) => {
    const { link } = taskBody.parse(req.body);
    const p = await findProgress(res.locals.userId);
    needPlan(p);
    const { skillId } = req.params;
    if (!openWork(p).now.some((i) => i.skillId === skillId)) throw new HttpError(403, "task_closed", "This task isn't open. Finish this week's tasks first.");
    p.finished.push({ skillId, link });
    res.json(await pathView(p));
  });

  r.delete("/tasks/:skillId", async (req, res) => {
    const p = await findProgress(res.locals.userId);
    needPlan(p);
    const kept = p.finished.filter((f) => f.skillId !== req.params.skillId);
    if (kept.length === p.finished.length) throw new HttpError(404, "not_found", "That task isn't finished.");
    p.set("finished", kept);
    // A task from an earlier role isn't in this plan, so undoing it needs a new plan to show it again.
    res.json(await pathView(p));
  });
  return r;
}
