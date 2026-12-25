export type Interest = "visual" | "logic" | "data" | "systems" | "unsure";

export interface Role {
  id: string;
  name: string;
  summary: string;
  /** Starter order for learning, written by us. NOT based on job postings; step 2 replaces it with evidence. */
  starterSkills: string[];
}

export const ROLES: Role[] = [
  { id: "fullstack", name: "Full Stack Developer", summary: "Builds whole web apps, from the screen to the database.", starterSkills: ["html", "css", "javascript", "git", "react", "node", "express", "mongodb"] },
  { id: "frontend", name: "Frontend Developer", summary: "Builds the part of a website people see and use.", starterSkills: ["html", "css", "javascript", "git", "react", "typescript", "tailwind"] },
  { id: "backend", name: "Backend Developer", summary: "Builds the logic, data and services behind an app.", starterSkills: ["javascript", "git", "sql", "node", "express", "rest", "testing"] },
  { id: "data-analyst", name: "Data Analyst", summary: "Finds answers in data and explains them clearly.", starterSkills: ["excel", "sql", "statistics", "python", "pandas", "powerbi"] },
  { id: "cloud-devops", name: "Cloud and DevOps Engineer", summary: "Keeps apps running, and makes releasing them safe.", starterSkills: ["linux", "git", "python", "docker", "aws", "cicd", "kubernetes"] },
];

export const ROLE_IDS = ROLES.map((r) => r.id);
