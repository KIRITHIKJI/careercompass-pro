import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { User, Progress } from "../models.js";
import { endSession, requireUser, startSession } from "../auth.js";
import { HttpError } from "../lib/httpError.js";

const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address."));
// bcrypt ignores everything after 72 bytes, so longer passwords are refused instead of silently cut.
const password = z.string().min(8, "Use at least 8 characters for your password.")
  .refine((p) => Buffer.byteLength(p) <= 72, "Use a password of 72 characters or fewer.");
const signupBody = z.object({ name: z.string().trim().min(1, "Enter your name.").max(80), email, password });
const loginBody = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) });

const DUMMY_HASH = bcrypt.hashSync("no such user", 10);
const tooMany = { error: { code: "too_many", message: "Too many attempts. Please wait 15 minutes and try again." } };

export function authRoutes() {
  const r = Router();
  const base = { windowMs: 15 * 60 * 1000, standardHeaders: true, legacyHeaders: false, message: tooMany } as const;
  // Two limits: failed tries per account, and a looser one per network, since a college often shares one address.
  const perAccount = rateLimit({
    ...base, limit: 5, skipSuccessfulRequests: true,
    keyGenerator: (req) => `login:${String(req.body?.email ?? "").trim().toLowerCase().slice(0, 254)}`,
  });
  const perNetwork = rateLimit({ ...base, limit: 100, skipSuccessfulRequests: true });
  const signupLimit = rateLimit({ ...base, limit: 50 });

  r.post("/signup", signupLimit, async (req, res) => {
    const body = signupBody.parse(req.body);
    const taken = new HttpError(409, "email_taken", "An account with this email already exists. Try logging in.");
    if (await User.exists({ email: body.email })) throw taken;
    let user;
    try {
      user = await User.create({ name: body.name, email: body.email, passwordHash: await bcrypt.hash(body.password, 10) });
    } catch (e) {
      if ((e as { code?: number }).code === 11000) throw taken;
      throw e;
    }
    await Progress.create({ userId: user._id });
    await startSession(res, user._id);
    res.status(201).json({ user: { name: user.name, email: user.email } });
  });

  r.post("/login", perNetwork, perAccount, async (req, res) => {
    const body = loginBody.parse(req.body);
    const user = await User.findOne({ email: body.email });
    const ok = await bcrypt.compare(body.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw new HttpError(401, "bad_login", "That email and password don't match.");
    await startSession(res, user._id);
    res.json({ user: { name: user.name, email: user.email } });
  });

  r.post("/logout", async (req, res) => {
    await endSession(req, res);
    res.status(204).end();
  });

  r.get("/me", requireUser, async (_req, res) => {
    const user = await User.findById(res.locals.userId);
    if (!user) throw new HttpError(401, "signed_out", "Please log in to continue.");
    res.json({ user: { name: user.name, email: user.email } });
  });
  return r;
}
