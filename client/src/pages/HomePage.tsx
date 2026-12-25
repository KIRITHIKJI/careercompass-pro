import { Link } from "react-router-dom";
import { usePath } from "../state";
import { primary } from "../ui";

const NEXT: Record<number, { title: string; text: string; action: string }> = {
  1: { title: "Tell us where you're starting from", text: "Upload a resume or answer four quick questions. Either way works.", action: "Start with About you" },
  2: { title: "Pick a role to aim for", text: "You can change it later without losing anything.", action: "Pick a role" },
  3: { title: "Your path is set up", text: "The next stage, See your gaps, is coming soon. Until then, you can check that your skills and role are right.", action: "Review My Path" },
};

export function HomePage({ name }: { name: string }) {
  const { path } = usePath();
  const next = NEXT[path.currentStage]!;
  const learning = path.skills.filter((s) => s.status === "learning");
  const proven = path.skills.filter((s) => s.status === "proven");
  return (
    <>
      <p className="text-soft">Hello, {name}</p>
      <section className="mt-2">
        <h1>{next.title}</h1>
        <p className="mt-3 max-w-prose">{next.text}</p>
        <Link className={`${primary} mt-6`} to="/path">{next.action}</Link>
      </section>
      {(path.role || path.skills.length > 0) && (
        <section className="mt-12 border-t border-rule pt-8">
          <h2>Your skills</h2>
          {path.role && <p className="mt-1 text-soft">Your chosen role: {path.role.name}</p>}
          <dl className="mt-5 space-y-6">
            {path.nextSkills.length > 0 && <Group name="Missing" items={path.nextSkills.map((s) => s.name)}
              note="The first few to learn. This is our own starter order, not based on job postings yet." />}
            <Group name="Learning" items={learning.map((s) => s.name)} note={learning.length ? "From your resume. We haven't checked these yet." : "Nothing here yet."} />
            <Group name="Proven" items={proven.map((s) => s.name)} note={proven.length ? "" : "Nothing here yet. Proving a skill with a project is coming soon."} />
          </dl>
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
