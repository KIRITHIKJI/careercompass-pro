import { SKILLS } from "../data/skills.js";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[\\s-]+");

// A match must not be glued to a letter, digit, + or #, so "Java" never matches "JavaScript".
const wrap = (words: string[], flags: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}+#])(?:${words.map(escape).join("|")})(?![\\p{L}\\p{N}+#])`, flags);

const PATTERNS = SKILLS.map((s) => ({
  id: s.id,
  any: wrap(s.aliases, "iu"),
  exact: s.exactAliases ? wrap(s.exactAliases, "u") : null,
}));

/** Returns approved skill ids found in the text, in list order. */
export function matchSkills(text: string): string[] {
  // Links such as github.com/someone say nothing about a skill.
  const clean = text
    .normalize("NFKC")
    .replace(/https?:\/\/\S+|www\.\S+|\S+@\S+|\b[\w-]+\.(?:com|in|org|io|dev)\/\S*/gi, " ");
  return PATTERNS.filter((p) => p.any.test(clean) || p.exact?.test(clean)).map((p) => p.id);
}
