// The approved skill list. Skills shown anywhere in the app come only from here.
export interface Skill {
  id: string;
  name: string;
  /** Other spellings, matched as whole words, ignoring case. */
  aliases: string[];
  /** Spellings that must match case exactly, because the lowercase form is an ordinary word. */
  exactAliases?: string[];
}

export const SKILLS: Skill[] = [
  { id: "html", name: "HTML", aliases: ["html", "html5"] },
  { id: "css", name: "CSS", aliases: ["css", "css3"] },
  { id: "javascript", name: "JavaScript", aliases: ["javascript", "java script", "ecmascript", "es6"], exactAliases: ["JS"] },
  { id: "typescript", name: "TypeScript", aliases: ["typescript", "type script"] },
  { id: "react", name: "React", aliases: ["reactjs", "react.js", "react js"], exactAliases: ["React", "REACT"] },
  { id: "angular", name: "Angular", aliases: ["angular", "angularjs", "angular.js"] },
  { id: "tailwind", name: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"] },
  { id: "bootstrap", name: "Bootstrap", aliases: ["bootstrap"] },
  { id: "node", name: "Node.js", aliases: ["nodejs", "node.js", "node js"], exactAliases: ["Node"] },
  { id: "express", name: "Express", aliases: ["expressjs", "express.js", "express js"], exactAliases: ["Express"] },
  { id: "java", name: "Java", aliases: ["java", "core java"] },
  { id: "spring", name: "Spring Boot", aliases: ["spring boot", "springboot"] },
  { id: "python", name: "Python", aliases: ["python", "python3"] },
  { id: "django", name: "Django", aliases: ["django"] },
  { id: "flask", name: "Flask", aliases: ["flask"] },
  { id: "cpp", name: "C++", aliases: ["c++", "cpp"] },
  { id: "rest", name: "REST APIs", aliases: ["rest api", "rest apis", "restful", "restful api", "restful apis"] },
  { id: "sql", name: "SQL", aliases: ["sql"] },
  { id: "mysql", name: "MySQL", aliases: ["mysql", "my sql"] },
  { id: "postgresql", name: "PostgreSQL", aliases: ["postgresql", "postgres", "postgre sql"] },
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
  { id: "cicd", name: "CI/CD", aliases: ["ci/cd", "ci cd", "github actions", "jenkins"] },
];

export const SKILL_IDS = new Set(SKILLS.map((s) => s.id));
