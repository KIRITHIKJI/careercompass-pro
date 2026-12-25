import { describe, expect, it } from "vitest";
import { LEARNING } from "../src/data/learning.js";
import { SKILLS } from "../src/data/skills.js";
import { countDemand, matchScore } from "../src/lib/evidence.js";
import { buildPlan, orderSkills } from "../src/lib/plan.js";
import { postingSkills, removeContacts, sentenceFor } from "../src/lib/postings.js";

const many = (n: number, skills: string[]) => Array.from({ length: n }, () => ({ skills }));

describe("counting", () => {
  it("counts each posting once per skill, including implied skills", () => {
    const text = "We use MySQL.\nMySQL again, and Express.";
    expect(postingSkills(text)).toEqual(["node", "express", "sql", "mysql"]);
    const d = countDemand([{ skills: postingSkills(text) }, { skills: ["sql"] }], []);
    expect(d.counts.get("sql")).toBe(2);
    expect(d.counts.get("mysql")).toBe(1);
  });

  it("puts most asked for first, and drops our starter order at 10 postings", () => {
    expect(countDemand([], ["html", "css"]).order).toEqual(["html", "css"]);
    expect(countDemand([{ skills: ["react", "git"] }, { skills: ["git"] }], ["html", "git"]).order).toEqual(["git", "react", "html"]);
    expect(countDemand(many(10, ["react"]), ["html"]).order).toEqual(["react"]);
  });

  it("finds the sentence behind a count", () => {
    const text = "Great team. You will write Express services. Node.js is a must.";
    expect(sentenceFor(text, "node")).toEqual({ sentence: "Node.js is a must.", via: null });
    expect(sentenceFor("Work with Spring Boot daily.", "java")).toEqual({ sentence: "Work with Spring Boot daily.", via: "spring" });
  });

  it.each(["hr.team@example.co.in", "hr [at] example [dot] com", "+91 98765 43210", "9876543210", "098765-43210", "(022) 2345 6789", "Call us: 2345 6789"])(
    "removes contact detail: %s", (c) => {
      const out = removeContacts(`Apply now: ${c} today`);
      expect(out).toContain("[removed]");
      expect(out).not.toMatch(/\d{4}|example/);
    });
  it.each(["Stipend 15000 - 25000 a month", "Pay 3,00,000 - 5,00,000", "2025-2026 batch", "Batch 2024, 2025, 2026"])("keeps: %s", (t) => expect(removeContacts(t)).toBe(t));
});

describe("match score", () => {
  it("is the share of all mentions covered, rounded down, from 10 postings", () => {
    const d = countDemand([...many(7, ["react", "git"]), ...many(3, ["react"])], []); // 10 react + 7 git
    expect(matchScore(d, new Set(["react"]))).toBe(58);
    expect(matchScore(d, new Set(["react", "git", "java"]))).toBe(100);
    expect(matchScore(d, new Set())).toBe(0);
    expect(matchScore(countDemand(many(9, ["react"]), []), new Set(["react"]))).toBeNull();
  });
});

describe("plan", () => {
  it("has a complete entry for every skill, with no circular needs", () => {
    expect(Object.keys(LEARNING).sort()).toEqual(SKILLS.map((s) => s.id).sort());
    for (const { id } of SKILLS) {
      const order = orderSkills([id], new Set()).map((s) => s.skillId);
      expect(order.at(-1)).toBe(id);
      for (const [i, s] of order.entries()) for (const n of LEARNING[s]!.needs) expect(order.indexOf(n)).toBeLessThan(i);
    }
  });

  it("follows demand but puts needed skills first, and skips covered ones", () => {
    expect(orderSkills(["react", "git"], new Set(["html"])).map((s) => s.skillId)).toEqual(["css", "javascript", "react", "git"]);
    expect(orderSkills(["dsa", "java"], new Set()).map((s) => s.skillId)).toEqual(["java", "dsa"]);
    expect(orderSkills(["dsa"], new Set(["cpp"])).map((s) => s.skillId)).toEqual(["dsa"]);
  });

  it("spreads work over weeks by free hours", () => {
    // HTML 6h, CSS 10h, JavaScript 25h at 8 hours a week
    expect(buildPlan(["html", "css", "javascript"], new Set(), 8).map((i) => [i.skillId, i.startWeek, i.endWeek]))
      .toEqual([["html", 1, 1], ["css", 1, 2], ["javascript", 3, 6]]);
  });
});
