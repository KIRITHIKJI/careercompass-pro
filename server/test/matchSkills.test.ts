import { describe, expect, it } from "vitest";
import { matchSkills } from "../src/lib/matchSkills.js";
import { SKILL_IDS } from "../src/data/skills.js";
import { ROLES } from "../src/data/roles.js";

describe("skill matching", () => {
  it.each([
    ["ReactJS", ["react"]], ["React.js", ["react"]], ["Built with React, daily", ["react"]],
    ["JavaScript", ["javascript"]], ["Java", ["java"]], ["Java/JavaScript", ["javascript", "java"]],
    ["Skills: JAVA; javascript", ["javascript", "java"]],
    ["NodeJS and Express.js", ["node", "express"]], ["C++", ["cpp"]], ["MySQL", ["sql", "mysql"]], ["SQL, MySQL.", ["sql", "mysql"]],
    ["PostgreSQL", ["sql", "postgresql"]], ["Power  BI", ["powerbi"]], ["CI/CD", ["cicd"]], ["k8s", ["kubernetes"]],
    ["Next.js", ["react", "nextjs"]], ["NEXT.JS", ["react", "nextjs"]], ["React Native", []], ["React and React Native", ["react"]],
    ["React JS", ["react"]], ["Vue.JS", []], ["Redux Toolkit", ["redux"]], ["C#", ["csharp"]], ["C++/C#", ["cpp", "csharp"]],
    ["MS Azure, Figma", ["figma", "azure"]], ["Data Structures & Algorithms", ["dsa"]], ["DSA", ["dsa"]],
    ["Express", ["node", "express"]], ["Spring Boot", ["java", "spring"]], ["Socket.io/Node.js/Express", ["node", "express"]],
  ])("%s", (text, expected) => expect(matchSkills(text)).toEqual(expected));

  it.each(["JavaScripts1", "I react quickly to change and excel at teamwork", "digital", "I express ideas well", "https://github.com/someone", "github.com/someone", "me@java.com", "Excel in a fast-paced team"])(
    "finds nothing in: %s", (text) => expect(matchSkills(text)).toEqual([]));

  it("roles use only approved skills", () => {
    for (const r of ROLES) for (const s of r.starterSkills) expect(SKILL_IDS.has(s), `${r.id}: ${s}`).toBe(true);
  });
});
