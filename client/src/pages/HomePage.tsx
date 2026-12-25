import type { PathData } from "../api";
import { Link } from "react-router-dom";
import { usePath } from "../state";
import { primary } from "../ui";

function nextStep(p: PathData): { title: string; text: string; action: string; stage: number } {
  if (p.currentStage === 1) return { title: "Tell us where you're starting from", text: "Upload a resume or answer four quick questions. Either way works.", action: "Start with About you", stage: 1 };
  if (p.currentStage === 2) return { title: "Pick a role to aim for", text: "You can change it later without losing anything.", action: "Pick a role", stage: 2 };
  if (!p.plan) return { title: "See what to learn first", text: `Check your gaps for ${p.role?.name}, then make your plan.`, action: "See your gaps", stage: 3 };
  const task = p.plan.thisWeek[0];
  if (task) return { title: `Learn ${task.name}`, text: task.task, action: "Open this week's tasks", stage: 4 };
  if (p.plan.outdated) return { title: "Your plan has changed", text: "New postings or changes to your details mean there is more to learn.", action: "Update my plan", stage: 4 };
  if (p.currentStage === 5) return { title: "You're ready for the next stop", text: "Get ready to apply is coming soon. You have finished every task in your plan.", action: "Review My Path", stage: 5 };
  return { title: "You've finished your plan", text: "Add more job postings to check your skills against what employers ask for.", action: "Add a job posting", stage: 3 };
}

export function HomePage({ name }: { name: string }) {
  const { path } = usePath();
  const next = nextStep(path);
  const learning = path.skills.filter((s) => s.status === "learning");
  const proven = path.skills.filter((s) => s.status === "proven");
  return (
    <>
      <p className="text-soft">Hello, {name}</p>
      <section className="mt-2">
        <h1>{next.title}</h1>
        <p className="mt-3 max-w-prose">{next.text}</p>
        <Link className={`${primary} mt-6`} to="/path" state={{ stage: next.stage }}>{next.action}</Link>
      </section>
      {path.role && (
        <section className="mt-12 border-t border-rule pt-8">
          <h2>Match score for {path.role.name}</h2>
          {path.matchScore !== null
            ? <><p className="mt-2 text-4xl font-bold text-accent">{path.matchScore}%</p><p className="mt-1 text-soft">Includes skills not proven yet. Based on {path.postings.total} job postings.</p></>
            : <p className="mt-2 text-soft">Your score appears once this role has {path.postings.enough} job postings. It has {path.postings.total} so far.</p>}
        </section>
      )}
      {(path.role || path.skills.length > 0) && (
        <section className="mt-12 border-t border-rule pt-8">
          <h2>Your skills</h2>
          <dl className="mt-5 space-y-6">
            {path.nextSkills.length > 0 && <Group name="Missing" items={path.nextSkills.map((s) => s.name)}
              note={path.postings.total ? "The first few to learn." : "The first few to learn. This is our own starter order, not based on job postings yet."} />}
            <Group name="Learning" items={learning.map((s) => s.name)} note={learning.length ? "From your resume or finished tasks. Not proven yet." : "Nothing here yet."} />
            <Group name="Proven" items={proven.map((s) => s.name)} note={proven.length ? "" : "Nothing here yet. Proving a skill with a project is coming soon."} />
          </dl>
        </section>
      )}
      {path.plan && path.plan.thisWeek.length > 0 && (
        <section className="mt-12 border-t border-rule pt-8">
          <h2>This week's tasks</h2>
          <ul className="mt-4 space-y-4">{path.plan.thisWeek.map((t) => <li key={t.id}><p className="font-bold">{t.name}</p><p>{t.task}</p></li>)}</ul>
        </section>
      )}
    </>
  );
}

function Group({ name, items, note }: { name: string; items: string[]; note: string }) {
  return (
    <div className="sm:grid sm:grid-cols-[8rem_1fr]">
      <dt className="font-bold">{name}</dt>
      <dd>{items.length > 0 && <p>{items.join(", ")}</p>}{note && <p className="text-soft">{note}</p>}</dd>
    </div>
  );
}
