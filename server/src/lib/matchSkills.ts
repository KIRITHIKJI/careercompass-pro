import { SKILLS, withImplied } from "../data/skills.js";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[\\s-]+");

// A match must not be glued to a letter, digit, + or #, so "Java" never matches "JavaScript".
const wrap = (words: string, flags: string) => new RegExp(`(?<![\\p{L}\\p{N}+#])(?:${words})(?![\\p{L}\\p{N}+#])`, flags);
const anyOf = (words: string[]) => [...words].sort((a, b) => b.length - a.length).map(escape).join("|");

const PATTERNS: { id: string | null; re: RegExp }[] = [
  ...SKILLS.flatMap((s) => [
    { id: s.id, re: wrap(anyOf(s.aliases), "giu") },
    ...(s.exactAliases ? [{ id: s.id, re: wrap(anyOf(s.exactAliases), "gu") }] : []),
  ]),
  // Phrases that only look like a skill. They win because the longest match wins.
  { id: null, re: wrap(anyOf(["react native", "excel in", "excel at", "american express", "express interest", "express yourself"]), "giu") },
  { id: null, re: wrap("[\\p{L}\\p{N}]+\\.js|(?:vue|three|nest|nuxt|ember|backbone|d3) js", "giu") },
];

// Links and email addresses say nothing about a skill. Socket.io and Draw.io are tool names, not links.
const LINKS = /https?:\/\/\S+|www\.\S+|\S+@\S+|\b(?!(?:socket|draw)\.io\b)[\w-]+\.(?:com|in|org|io|dev)\/\S*/gi;

export interface Mention { id: string; start: number; end: number }

/** Skills written in the text itself. The longest match wins, so "Next.js" is never also "JS". */
export function findMentions(text: string): Mention[] {
  const clean = text.replace(LINKS, (m) => " ".repeat(m.length)); // same length, so positions stay right
  const all = PATTERNS.flatMap(({ id, re }) => [...clean.matchAll(re)].map((m) => ({ id, start: m.index, end: m.index + m[0].length })));
  all.sort((a, b) => (b.end - b.start) - (a.end - a.start) || Number(a.id === null) - Number(b.id === null));
  const taken: typeof all = [];
  for (const m of all) if (!taken.some((t) => m.start < t.end && t.start < m.end)) taken.push(m);
  return taken.filter((m): m is Mention => m.id !== null).sort((a, b) => a.start - b.start);
}

/** Approved skill ids found in the text, with implied skills, in list order. */
export const matchSkills = (text: string): string[] => withImplied(findMentions(text.normalize("NFKC")).map((m) => m.id));
