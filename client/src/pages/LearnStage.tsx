import { useState, type FormEvent } from "react";
import { api, messageOf, type PathData, type Task } from "../api";
import { usePath } from "../state";
import { Button, Problem, field, quiet } from "../ui";

const weeks = (t: { startWeek: number; endWeek: number }) => (t.startWeek === t.endWeek ? `Week ${t.startWeek}` : `Weeks ${t.startWeek} to ${t.endWeek}`);
const link = "font-bold text-accent underline underline-offset-4 wrap-anywhere";

export function LearnStage() {
  const { path, setPath } = usePath();
  const plan = path.plan!;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function run(call: () => Promise<PathData>, done: string) {
    setBusy(true); setError("");
    try {
      const p = await call();
      setNotice(p.currentStage === 5 && path.currentStage < 5 ? `${done} Get ready to apply is now open.` : done);
      setPath(p);
    } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-8">
      <p className="text-soft">Planned for {path.hoursPerWeek} free hours a week. Weeks follow your progress, not the calendar, so you never fall behind.</p>
      <div role="status">{notice && <p className="border-l-4 border-accent pl-3 font-bold">{notice}</p>}</div>
      <Problem>{error}</Problem>
      {plan.outdated && (
        <div className="space-y-3 border-l-4 border-accent pl-4">
          <p>New postings or changes to your details would change this plan. Finished tasks are kept.</p>
          <Button busy={busy} onClick={() => run(() => api("POST", "/path/plan", {}), "Your plan is up to date.")}>Update my plan</Button>
        </div>
      )}
      {plan.thisWeek.length > 0 ? (
        <section>
          <h3 className="text-lg font-bold">This week's tasks</h3>
          <ul className="divide-y divide-rule">{plan.thisWeek.map((t) => (
            <TaskItem key={t.id} task={t} total={path.postings.total} busy={busy}
              onFinish={(url) => run(() => api("PUT", `/path/tasks/${t.id}`, { link: url }), `${t.name} is finished.`)} />
          ))}</ul>
        </section>
      ) : !plan.outdated && <p>You have finished every task in this plan.</p>}
      {plan.later.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer font-bold text-accent">Later weeks ({plan.later.length} {plan.later.length === 1 ? "skill" : "skills"})</summary>
          <p className="text-soft">These open when you finish this week's tasks.</p>
          <ul className="mt-2 text-soft">{plan.later.map((t) => <li key={t.id} className="flex justify-between gap-4 py-1"><span>{t.name}</span><span className="shrink-0">{weeks(t)}</span></li>)}</ul>
        </details>
      )}
      {plan.finished.length > 0 && (
        <section>
          <h3 className="text-lg font-bold">Finished, not proven yet</h3>
          <ul>{plan.finished.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-4 py-1">
              <span className="min-w-0">{f.name}: <a className={link} href={f.link} target="_blank" rel="noopener noreferrer nofollow">your work</a></span>
              <button className={quiet} disabled={busy} onClick={() => run(() => api("DELETE", `/path/tasks/${f.id}`), `${f.name} is no longer marked as finished.`)}>Undo<span className="sr-only"> {f.name}</span></button>
            </li>
          ))}</ul>
        </section>
      )}
    </div>
  );
}

function TaskItem({ task, total, busy, onFinish }: { task: Task; total: number; busy: boolean; onFinish: (url: string) => void }) {
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); onFinish(String(new FormData(e.currentTarget).get("link"))); };
  const why = task.count > 0 ? `Asked for in ${task.count} of ${total} ${total === 1 ? "posting" : "postings"}.` : task.neededFor ? `You need this before ${task.neededFor}.` : "From our starter order.";
  return (
    <li className="space-y-3 py-5">
      <div><h4 className="font-bold">{task.name}</h4><p className="text-soft">{weeks(task)}, about {task.hours} hours. {why}</p></div>
      <p>Learn: <a className={link} href={task.link} target="_blank" rel="noopener noreferrer">{task.source}</a> (free)</p>
      <p>Build: {task.task}</p>
      <form onSubmit={submit} className="space-y-3">
        <label className="block font-bold">Link to your work<input className={`${field} mt-1 font-normal`} name="link" type="url" required maxLength={500} placeholder="https://" /></label>
        <Button busy={busy}>Finish {task.name}</Button>
      </form>
    </li>
  );
}
