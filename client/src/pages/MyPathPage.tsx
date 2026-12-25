import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import type { PathData, Stage } from "../api";
import { usePath } from "../state";
import { AboutStage } from "./AboutStage";
import { GapsStage } from "./GapsStage";
import { LearnStage } from "./LearnStage";
import { RoleStage } from "./RoleStage";

const LABEL = { done: "Finished", open: "You are here", locked: "Locked" };

export function MyPathPage() {
  const { path, setPath } = usePath();
  const [shown, setShown] = useState(Math.min(Number(useLocation().state?.stage) || path.currentStage, path.currentStage));
  const panel = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!moved.current) return;
    panel.current?.focus({ preventScroll: true });
    panel.current?.closest("li")?.scrollIntoView({ block: "start" });
  }, [shown]);

  const show = (n: number) => { moved.current = true; setShown(n); };
  const saved = (p: PathData) => { setPath(p); show(p.currentStage); };

  return (
    <>
      <h1>My Path</h1>
      <p className="mt-3 text-soft">Five stops, one at a time. You can go back and edit any finished stop.</p>
      <ol className="mt-8">
        {path.stages.map((s, i) => {
          const isShown = s.number === shown;
          const last = i === path.stages.length - 1;
          return (
            <li key={s.key} className="relative scroll-mt-4 pb-9 pl-12">
              {!last && <span aria-hidden className={`absolute top-4 -bottom-4 left-[0.8125rem] w-1.5 ${s.state === "done" ? "bg-accent" : "bg-rule"}`} />}
              <span aria-hidden className={`absolute top-1 left-0 grid size-8 place-items-center rounded-full border-4 text-sm font-bold ${
                s.state === "done" ? "border-accent bg-accent text-white" : s.state === "open" ? "border-accent bg-white text-accent" : "border-rule bg-paper text-soft"}`}>
                {s.state === "done" ? "✓" : s.number}
              </span>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h2 className={s.state === "locked" ? "text-soft" : ""}>{s.name}</h2>
                {s.state !== "locked" && !isShown
                  ? <button className="min-h-11 font-bold text-accent underline underline-offset-4" onClick={() => show(s.number)}>{s.state === "open" ? "Continue" : s.number < 3 ? "Edit" : "Open"}<span className="sr-only"> {s.name}</span></button>
                  : <span className={s.state === "open" ? "font-bold text-accent" : "text-soft"}>{s.number === 4 && s.state === "done" && path.plan?.thisWeek.length ? "Tasks left" : LABEL[s.state]}</span>}
              </div>
              {s.state === "locked" && <p className="text-soft">{s.note}</p>}
              {s.state === "done" && !isShown && <p className="text-soft">{summary(s, path)}</p>}
              {isShown && (
                <div ref={panel} tabIndex={-1} className="mt-4 outline-none" role="group" aria-label={s.name}>
                  {s.number === 1 ? <AboutStage onSaved={saved} /> : s.number === 2 ? <RoleStage onSaved={saved} />
                    : s.number === 3 ? <GapsStage key={path.role?.id} onPlan={(p) => { setPath(p); show(4); }} />
                    : s.number === 4 ? <LearnStage /> : <p><strong>Coming soon.</strong> This stop will help you build an honest resume and practise interviews.</p>}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

function summary(s: Stage, p: PathData) {
  if (s.number === 2) return p.role?.name;
  if (s.number === 3) return p.postings.total ? `Based on ${p.postings.total} job ${p.postings.total === 1 ? "posting" : "postings"}` : "Based on our starter order";
  if (s.number === 4) return p.plan?.thisWeek.length ? "You still have tasks to do" : "All tasks finished";
  return p.startedWith === "resume" ? `Started with a resume, ${p.resumeSkills.length} ${p.resumeSkills.length === 1 ? "skill" : "skills"} confirmed` : "Started from scratch";
}
