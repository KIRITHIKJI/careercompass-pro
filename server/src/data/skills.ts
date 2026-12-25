// The approved skill list. Skills shown anywhere in the app come only from here.
export interface Skill {
  id: string;
  name: string;
  /** Other spellings, matched as whole words, ignoring case. */
  aliases: string[];
  /** Spellings that must match case exactly, because the lowercase form is an ordinary word. */
  exactAliases?: string[];
  /** Knowing this skill also counts as knowing these. */
  implies?: string[];
}

export const SKILLS: Skill[] = [
  { id: "html", name: "HTML", aliases: ["html", "html5"] },
  { id: "css", name: "CSS", aliases: ["css", "css3"] },
  { id: "javascript", name: "JavaScript", aliases: ["javascript", "java script", "ecmascript", "es6"], exactAliases: ["JS"] },
  { id: "typescript", name: "TypeScript", aliases: ["typescript", "type script"] },
  { id: "react", name: "React", aliases: ["reactjs", "react.js", "react js"], exactAliases: ["React", "REACT"] },
  { id: "nextjs", name: "Next.js", aliases: ["nextjs", "next.js", "next js"], implies: ["react"] },
  { id: "redux", name: "Redux", aliases: ["redux", "redux toolkit", "react redux"] },
  { id: "angular", name: "Angular", aliases: ["angular", "angularjs", "angular.js"] },
  { id: "tailwind", name: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"] },
  { id: "bootstrap", name: "Bootstrap", aliases: ["bootstrap"] },
  { id: "figma", name: "Figma", aliases: ["figma"] },
  { id: "node", name: "Node.js", aliases: ["nodejs", "node.js", "node js"], exactAliases: ["Node"] },
  { id: "express", name: "Express", aliases: ["expressjs", "express.js", "express js"], exactAliases: ["Express"], implies: ["node"] },
  { id: "java", name: "Java", aliases: ["java", "core java"] },
  { id: "spring", name: "Spring Boot", aliases: ["spring boot", "springboot"], implies: ["java"] },
  { id: "python", name: "Python", aliases: ["python", "python3"] },
  { id: "django", name: "Django", aliases: ["django"] },
  { id: "flask", name: "Flask", aliases: ["flask"] },
  { id: "cpp", name: "C++", aliases: ["c++", "cpp"] },
  { id: "csharp", name: "C#", aliases: ["c#", "c sharp", "csharp"] },
  { id: "dsa", name: "Data structures and algorithms (DSA)", aliases: ["dsa", "data structures and algorithms", "data structures & algorithms", "data structures and algorithm", "data structures", "data structure"] },
  { id: "rest", name: "REST APIs", aliases: ["rest api", "rest apis", "restful", "restful api", "restful apis"] },
  { id: "sql", name: "SQL", aliases: ["sql"] },
  { id: "mysql", name: "MySQL", aliases: ["mysql", "my sql"], implies: ["sql"] },
  { id: "postgresql", name: "PostgreSQL", aliases: ["postgresql", "postgres", "postgre sql"], implies: ["sql"] },
  { id: "mongodb", name: "MongoDB", aliases: ["mongodb", "mongo db", "mongo"] },
  { id: "git", name: "Git", aliases: ["git", "github", "gitlab"] },
  { id: "testing", name: "Automated testing", aliases: ["unit testing", "automated testing", "jest", "vitest", "junit", "pytest"] },
  { id: "excel", name: "Excel", aliases: ["ms excel", "microsoft excel", "advanced excel"], exactAliases: ["Excel", "EXCEL"] },
  { id: "pandas", name: "Pandas", aliases: ["pandas"] },
  { id: "powerbi", name: "Power BI", aliases: ["power bi", "powerbi"] },
  { id: "tableau", name: "Tableau", aliases: ["tableau"] },
  { id: "statistics", name: "Statistics", aliases: ["statistics", "statistical analysis"] },
  { id: "linux", name: "Linux", aliases: ["linux", "ubuntu"] },
  { id: "docker", name: "Docker", aliases: ["docker"] },
  { id: "kubernetes", name: "Kubernetes", aliases: ["kubernetes", "k8s"] },
  { id: "aws", name: "AWS", aliases: ["aws", "amazon web services"] },
  { id: "azure", name: "Azure", aliases: ["azure", "microsoft azure", "ms azure"] },
  { id: "cicd", name: "CI/CD", aliases: ["ci/cd", "ci cd", "github actions", "jenkins"] },
];

export const SKILL_IDS = new Set(SKILLS.map((s) => s.id));

const IMPLIES = new Map(SKILLS.map((x) => [x.id, x.implies ?? []]));

/** Adds the skills that these skills imply, in list order. */
export function withImplied(ids: Iterable<string>): string[] {
  const all = new Set<string>();
  const add = (id: string) => { if (!all.has(id)) { all.add(id); IMPLIES.get(id)?.forEach(add); } };
  for (const id of ids) add(id);
  return SKILLS.filter((x) => all.has(x.id)).map((x) => x.id);
}
