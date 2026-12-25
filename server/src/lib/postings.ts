import { createHash } from "node:crypto";
import { withImplied } from "../data/skills.js";
import { findMentions } from "./matchSkills.js";

const GONE = "[removed]";
const digits = (s: string) => s.replace(/\D/g, "").length;
// "15000 - 25000" is pay, not a phone number.
const isPayRange = (s: string) => /^\d{4,6}[ \t]*-[ \t]*\d{4,6}$/.test(s) && s.split("-").every((n) => n.trim().endsWith("00"));

/** Removes email addresses and phone numbers. Runs before anything is saved. */
export function removeContacts(text: string): string {
  return text.normalize("NFKC").replace(/[\u2010-\u2015]/g, "-")
    .replace(/[\w.+%-]+[ \t]?@[ \t]?[\w-]+(?:\.[\w-]+)+/g, GONE)
    .replace(/[\w.+-]+[ \t]*[[(][ \t]*at[ \t]*[\])][ \t]*[\w-]+(?:[ \t]*(?:\.|[[(][ \t]*dot[ \t]*[\])])[ \t]*\w+)+/gi, GONE)
    .replace(/\b((?:call|phone|ph|tel|telephone|mob|mobile|whatsapp|contact)(?:[ \t]*(?:no|number|us|at|on))*[ \t.:-]*)(\+?[\d(][\d \t().-]{5,18}\d)/gi, `$1${GONE}`)
    .replace(/(?<![\d,])\+?\(?\d[\d \t().-]{8,18}\d(?![\d,])/g, (m) => (digits(m) >= 10 && digits(m) <= 14 && !isPayRange(m.trim()) ? GONE : m));
}

/** Same posting pasted with different spacing, case or punctuation gives the same print. */
export const fingerprint = (text: string) =>
  createHash("sha256").update(text.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim()).digest("hex");

const sentences = (text: string) => text.split(/\n+|(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);

/** Skills a posting asks for. Each posting counts once per skill, however often it is mentioned. */
export const postingSkills = (text: string) => withImplied(sentences(text).flatMap((s) => findMentions(s).map((m) => m.id)));

/** The sentence that mentions a skill, directly or through a skill that implies it. */
export function sentenceFor(text: string, skillId: string): { sentence: string; via: string | null } | null {
  let implied: { sentence: string; via: string } | null = null;
  for (const s of sentences(text)) {
    for (const m of findMentions(s)) {
      if (m.id === skillId) return { sentence: shorten(s, m.start), via: null };
      if (!implied && withImplied([m.id]).includes(skillId)) implied = { sentence: shorten(s, m.start), via: m.id };
    }
  }
  return implied;
}

function shorten(s: string, at: number, max = 240) {
  if (s.length <= max) return s;
  const from = Math.max(0, Math.min(at - max / 2, s.length - max));
  return `${from > 0 ? "…" : ""}${s.slice(from, from + max).trim()}${from + max < s.length ? "…" : ""}`;
}
