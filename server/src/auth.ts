import { createHash, randomBytes } from "node:crypto";
import type { Request, Response, NextFunction, CookieOptions } from "express";
import type { Types } from "mongoose";
import { Session } from "./models.js";
import { HttpError } from "./lib/httpError.js";

export const COOKIE = "cc_session";
const WEEK = 7 * 24 * 60 * 60 * 1000;
const hash = (t: string) => createHash("sha256").update(t).digest("hex");

const cookieOptions = (): CookieOptions => ({
  httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/",
});

export async function startSession(res: Response, userId: Types.ObjectId) {
  const token = randomBytes(32).toString("base64url");
  await Session.create({ tokenHash: hash(token), userId, expiresAt: new Date(Date.now() + WEEK) });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: WEEK });
}

export async function endSession(req: Request, res: Response) {
  const token: unknown = req.cookies?.[COOKIE];
  if (typeof token === "string") await Session.deleteOne({ tokenHash: hash(token) });
  res.clearCookie(COOKIE, cookieOptions());
}

/** The user id comes only from the session, never from the URL or the request body. */
export async function requireUser(req: Request, res: Response, next: NextFunction) {
  const token: unknown = req.cookies?.[COOKIE];
  const session = typeof token === "string"
    ? await Session.findOne({ tokenHash: hash(token), expiresAt: { $gt: new Date() } }) : null;
  if (!session) throw new HttpError(401, "signed_out", "Please log in to continue.");
  res.locals.userId = session.userId;
  next();
}
