import { z } from "zod";

export const hoursPerWeek = z.number("Enter your free hours per week.").int("Use a whole number of hours.")
  .min(1, "Enter at least 1 hour a week.").max(60, "Enter 60 hours a week or fewer.");
export const webLink = z.url({ protocol: /^https?$/, hostname: z.regexes.domain, error: "Enter a full link that starts with https://" }).max(500);
