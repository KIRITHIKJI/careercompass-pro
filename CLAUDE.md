# CareerCompass Pro

A free web app that takes a college student in India from "I don't know what employers want" to "I can show proof I'm ready". It is built in 7 steps, listed in [docs/ROADMAP.md](docs/ROADMAP.md). Build only the step the user has asked for.

## Rules

- Stack: React + TypeScript + Vite + Tailwind in /client, Node + Express + TypeScript + Zod + Mongoose in /server, MongoDB Atlas free tier. Tests with Vitest and Supertest.
- Everything must run on free tiers. Never commit secrets. Keep an .env.example up to date.
- Code does all counting and scoring. AI only reads and explains text.
- Skills and learning links come only from our own approved lists. Never invent a link, a statistic or a job posting. Label any sample data as sample data on screen.
- No points, badges or streaks.
- The menu has only three items: Home, My Path, Explore. New features go inside one of these.
- Every page has one main action, works on a phone, and has proper empty, loading and error states.
- A user can never read or change another user's data. Write a test for this for every new route.
- Show a plan of 5 lines or fewer, then start straight away. Stop only for a cost, deleting data, or a new account I must create.

## Speed rules

- Do all installs and anything that needs my permission at the start, then work without stopping. Ask me only if truly blocked. For small choices, pick one and list it in the report.
- Write tests only for the things listed in the step, and the rule about one user reaching another user's data. While building, run only the tests being touched. Run the full set once at the end.
- Do one browser run-through at the end, at phone size, plus a quick look at desktop size. Fix what is broken and leave visual polishing for step 7.
- If one bug takes more than 10 minutes, write it in the report and move on, unless it breaks login, data safety or either way to begin.

## Student flow

My Path has five stages: 1 About you, 2 Pick a role, 3 See your gaps, 4 Learn and build, 5 Get ready to apply. Only the current stage is open. Locked stages say in one line what opens them. Finished stages can be reopened and edited. The server decides which stage is open.

There are two ways to begin:

- "I have a resume": upload a PDF or Word file, then confirm the skills we found.
- "I'm starting from scratch": no resume needed. Ask four quick things: year of study, coding experience (none, a little, some), what sounds interesting (what people see, the logic behind it, data, keeping systems running, not sure), and hours free per week. Suggest up to 3 roles and say why. Never open with a long list of missing skills: show only the first 3 to learn. Their resume is later built from the work they finish.

Both ways join at stage 2.

Home shows, in this order: the one next step, match score for the chosen role, skills by status (Missing, Learning, Proven), this week's tasks, and saved events with dates.
