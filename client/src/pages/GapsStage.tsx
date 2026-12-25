import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, messageOf, type Evidence, type Gaps, type Named, type PathData } from "../api";
import { usePath } from "../state";
import { Button, HoursField, LoadFailed, Loading, Problem, field, quiet } from "../ui";

const jobs = (n: number) => `${n} ${n === 1 ? "posting" : "postings"}`;

export function GapsStage({ onPlan }: { onPlan: (p: PathData) => void }) {
  const { path, setPath } = usePath();
  const [gaps, setGaps] = useState<Gaps | null>(null);
  const [loadError, setLoadError] = useState("");
  const [showAll, setShowAll] = useState(path.startedWith !== "scratch");
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [askHours] = useState(path.hoursPerWeek === null);
  const [hours, setHours] = useState("");

  const load = useCallback(() => {
    setLoadError("");
    api<Gaps>("GET", "/path/gaps").then(setGaps).catch((e) => setLoadError(messageOf(e)));
  }, []);
  useEffect(load, [load]);

  async function makePlan(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try { onPlan(await api<PathData>("POST", "/path/plan", askHours ? { hoursPerWeek: Number(hours) } : {})); }
    catch (err) { setError(messageOf(err)); setBusy(false); }
  }
  async function remove(id: string, title: string) {
    if (!window.confirm(`Delete "${title}"? It will no longer count for anyone.`)) return;
    setError(""); setNotice("");
    try {
      const r = await api<{ path: PathData; gaps: Gaps }>("DELETE", `/path/postings/${id}`);
      setPath(r.path); setGaps(r.gaps); setNotice("Posting deleted.");
    } catch (err) { setError(messageOf(err)); }
  }

  if (loadError) return <LoadFailed message={loadError} retry={load} />;
  if (!gaps) return <Loading what="your gaps" />;
  const shown = showAll ? gaps.skills : gaps.skills.filter((s) => !s.have).slice(0, 3);
  return (
    <div className="space-y-7">
      <p>{gaps.total === 0
        ? <>Nobody has added a job posting for {path.role?.name} yet. This is <strong>our own starter order</strong>, not what employers asked for.</>
        : gaps.needed > 0
          ? <>Based on {jobs(gaps.total)} added by students. {gaps.needed} more {gaps.needed === 1 ? "is" : "are"} needed for percentages and a match score. Skills with no postings come from our starter order.</>
          : <>Based on {jobs(gaps.total)} added by students.</>}</p>

      <div>
        <h3 className="mb-1 font-bold">{showAll ? "Skills for this role" : "Your first 3 to learn"}</h3>
        {shown.length === 0 && <p>You already have every skill on this list.</p>}
        <ul className="divide-y divide-rule border-y border-rule">
          {shown.map((s) => <SkillRow key={`${s.id}-${gaps.total}`} skill={s} total={gaps.total} />)}
        </ul>
        {!showAll && <button className={`${quiet} mt-2`} onClick={() => setShowAll(true)}>Show all</button>}
      </div>

      <form onSubmit={makePlan} className="space-y-5">
        {!path.plan && askHours && <HoursField value={hours} onChange={setHours} />}
        <Problem>{error}</Problem>
        {!path.plan ? <Button busy={busy}>Make my plan</Button>
          : path.plan.outdated ? <Button busy={busy}>Update my plan</Button>
            : <p className="text-soft">Your plan is up to date with these postings.</p>}
      </form>

      <div className="space-y-4 border-t border-rule pt-5">
        <p role="status">{notice}</p>
        {adding
          ? <AddPosting onCancel={() => setAdding(false)} onAdded={(r) => {
              setPath(r.path); setGaps(r.gaps); setAdding(false);
              setNotice(`Posting added. We found ${r.found.map((s) => s.name).join(", ")}.`);
            }} />
          : <><button className={quiet} onClick={() => { setNotice(""); setAdding(true); }}>Add a job posting</button>
              <p className="text-soft">Found a real opening for this role? Paste it to make these numbers better for every student.</p></>}
        {gaps.mine.length > 0 && (
          <div><h3 className="font-bold">Postings you added</h3>
            <p className="text-soft">Only you can see this list.</p>
            <ul>{gaps.mine.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-4"><span className="min-w-0 wrap-anywhere">{m.title}, {m.company}</span>
                <button className={quiet} onClick={() => remove(m.id, m.title)}>Delete<span className="sr-only"> {m.title}</span></button></li>
            ))}</ul></div>
        )}
      </div>
    </div>
  );
}

function SkillRow({ skill, total }: { skill: Gaps["skills"][number]; total: number }) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<Evidence[] | null>(null);
  const [error, setError] = useState("");
  const load = () => {
    setError("");
    api<{ postings: Evidence[] }>("GET", `/path/gaps/${skill.id}`).then((r) => setList(r.postings)).catch((e) => setError(messageOf(e)));
  };
  const text = (
    <>
      <span className="min-w-0"><span className="block font-bold">{skill.name}</span>
        {total > 0 && <span className="block text-soft">{skill.count} of {jobs(total)}{skill.percent !== null && ` (${skill.percent}%)`}</span>}</span>
      <span className={`shrink-0 ${skill.have ? "text-accent" : "text-soft"}`}>{skill.have ? "✓ You have it" : "Missing"}</span>
    </>
  );
  if (skill.count === 0) return <li className="flex items-center justify-between gap-4 py-3">{text}</li>;
  return (
    <li>
      <button className="flex min-h-12 w-full items-center gap-3 py-3 text-left hover:text-accent" aria-expanded={open}
        onClick={() => { setOpen(!open); if (!list) load(); }}>
        <span aria-hidden className={`text-accent transition-transform ${open ? "rotate-90" : ""}`}>▸</span>
        <span className="flex min-w-0 flex-1 items-center justify-between gap-4">{text}</span>
      </button>
      {open && (
        <div className="pb-4 pl-6">
          {error ? <><Problem>{error}</Problem><button className={quiet} onClick={load}>Try again</button></>
            : !list ? <p role="status" className="text-soft">Loading postings…</p>
              : <ul className="space-y-4">{list.map((p) => (
                  <li key={p.id} className="wrap-anywhere">
                    <p className="font-bold">{p.link ? <a className="text-accent underline underline-offset-4" href={p.link} target="_blank" rel="noopener noreferrer nofollow">{p.title}</a> : p.title}, {p.company}</p>
                    <p>"{p.sentence}"</p>
                    {p.via && <p className="text-soft">{p.via} also counts as {skill.name}.</p>}
                  </li>
                ))}</ul>}
        </div>
      )}
    </li>
  );
}

type Added = { path: PathData; gaps: Gaps; found: Named[] };
function AddPosting({ onAdded, onCancel }: { onAdded: (r: Added) => void; onCancel: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [length, setLength] = useState(0);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setError("");
    try { onAdded(await api<Added>("POST", "/path/postings", body)); } catch (err) { setError(messageOf(err)); setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <h3 className="font-bold">Add a job posting</h3>
      <label className="block font-bold">Job title<input className={`${field} mt-1 font-normal`} name="title" required minLength={2} maxLength={150} autoFocus /></label>
      <label className="block font-bold">Company<input className={`${field} mt-1 font-normal`} name="company" required maxLength={150} /></label>
      <label className="block font-bold">Link (optional)<input className={`${field} mt-1 font-normal`} name="link" type="url" maxLength={500} placeholder="https://" /></label>
      <div>
        <label className="block font-bold">Full posting text
          <textarea className={`${field} mt-1 font-normal`} name="text" rows={9} required maxLength={20000} aria-describedby="posting-help" onChange={(e) => setLength(e.target.value.trim().length)} /></label>
        <p id="posting-help" className="mt-1 text-soft">{length < 300 ? `${length} of at least 300 characters. ` : ""}Other students will see the title, company and matching sentences, never who added it. We remove emails and phone numbers.</p>
      </div>
      <Problem>{error}</Problem>
      <div className="flex flex-wrap items-center gap-6"><Button busy={busy}>Add posting</Button><button type="button" className={quiet} onClick={onCancel}>Cancel</button></div>
    </form>
  );
}
