import { useState, type FormEvent } from "react";
import { api, messageOf, type Named, type PathData } from "../api";
import { usePath } from "../state";
import { Button, Problem, choice, field, primary, quiet } from "../ui";

type Way = "resume" | "scratch" | null;
interface Props { onSaved: (p: PathData) => void }

export function AboutStage({ onSaved }: Props) {
  const { path } = usePath();
  const [way, setWay] = useState<Way>(path.startedWith);
  if (!way) {
    return (
      <div className="space-y-6">
        <p>How would you like to begin? Both ways lead to the same next stop.</p>
        <div><button className={primary} onClick={() => setWay("resume")}>I have a resume</button>
          <p className="mt-2 text-soft">Upload it and confirm the skills we find.</p></div>
        <div><button className={primary} onClick={() => setWay("scratch")}>I'm starting from scratch</button>
          <p className="mt-2 text-soft">Answer four quick questions. No resume needed.</p></div>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      {way === "resume" ? <ResumeWay onSaved={onSaved} /> : <ScratchWay onSaved={onSaved} />}
      <button className={quiet} onClick={() => setWay(way === "resume" ? "scratch" : "resume")}>
        {way === "resume" ? "I don't have a resume" : "I have a resume instead"}
      </button>
    </div>
  );
}

function ResumeWay({ onSaved }: Props) {
  const { path, catalog } = usePath();
  const editing = path.startedWith === "resume";
  const [listed, setListed] = useState<Named[] | null>(editing ? path.skills : null);
  const [ticked, setTicked] = useState(new Set(path.skills.map((s) => s.id)));
  const [foundCount, setFoundCount] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true); setError("");
    try {
      if (file.size > 5 * 1024 * 1024) { setError("This file is larger than 5 MB. Please upload a smaller one."); return; }
      const form = new FormData();
      form.append("resume", file);
      const { found } = await api<{ found: Named[] }>("POST", "/path/resume", form);
      const known = new Map([...(listed ?? path.skills), ...found].map((s) => [s.id, s]));
      setListed([...known.values()]);
      setTicked((t) => new Set([...t, ...found.map((s) => s.id)]));
      setFoundCount(found.length);
    } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  }
  async function confirm(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try { onSaved(await api<PathData>("PUT", "/path/about/resume", { skillIds: [...ticked] })); }
    catch (err) { setError(messageOf(err)); setBusy(false); }
  }
  const toggle = (id: string) => setTicked((t) => { const n = new Set(t); if (!n.delete(id)) n.add(id); return n; });

  const picker = (
    <label className={`block font-bold ${listed ? "" : "rounded-md border-2 border-dashed border-soft bg-white p-5"}`}>
      {listed ? "Upload a different resume" : "Choose your resume"}
      <span className="block font-normal text-soft">PDF or Word (.docx), up to 5 MB. We read it once and don't keep the file.</span>
      <input type="file" accept=".pdf,.docx,.doc" disabled={busy} onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }}
        className="mt-3 block w-full font-normal file:mr-3 file:min-h-11 file:rounded-md file:border-0 file:bg-tint file:px-4 file:font-bold file:text-accent" />
    </label>
  );
  if (!listed) return <div className="space-y-4">{picker}{busy && <p role="status">Reading your resume…</p>}<Problem>{error}</Problem></div>;

  const rest = catalog.skills.filter((s) => !listed.some((l) => l.id === s.id));
  return (
    <form onSubmit={confirm} className="space-y-6">
      <p role="status">{foundCount === null ? "These are the skills you confirmed." : foundCount === 0
        ? "We read your resume but didn't find any skills from our list. You can add them below."
        : `We found ${foundCount} ${foundCount === 1 ? "skill" : "skills"}. Untick anything that isn't right.`}</p>
      {listed.length > 0 && (
        <fieldset><legend className="mb-2 font-bold">Your skills</legend>
          <div className="grid gap-2 sm:grid-cols-2">{listed.map((s) => (
            <label key={s.id} className={choice}><input type="checkbox" className="mt-1.5 size-4 accent-accent" checked={ticked.has(s.id)} onChange={() => toggle(s.id)} />{s.name}</label>
          ))}</div>
        </fieldset>
      )}
      {rest.length > 0 && (
        <label className="block font-bold">Add a skill we missed
          <select className={`${field} mt-1 font-normal`} value="" onChange={(e) => {
            const s = rest.find((x) => x.id === e.target.value);
            if (s) { setListed([...listed, s]); setTicked((t) => new Set([...t, s.id])); }
          }}><option value="">Choose a skill</option>{rest.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        </label>
      )}
      <Problem>{error}</Problem>
      <Button busy={busy}>{ticked.size ? "Confirm skills" : "Continue without skills"}</Button>
      <div className="border-t border-rule pt-5">{picker}</div>
    </form>
  );
}

const QUESTIONS = [
  { name: "year", label: "Which year are you in?", options: [["1", "First year"], ["2", "Second year"], ["3", "Third year"], ["4", "Fourth year"], ["graduated", "Graduated"]] },
  { name: "experience", label: "How much coding have you done?", options: [["none", "None"], ["little", "A little"], ["some", "Some"]] },
  { name: "interest", label: "What sounds most interesting?", options: [["visual", "What people see"], ["logic", "The logic behind it"], ["data", "Data"], ["systems", "Keeping systems running"], ["unsure", "Not sure yet"]] },
] as const;

function ScratchWay({ onSaved }: Props) {
  const { path } = usePath();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError("");
    try {
      onSaved(await api<PathData>("PUT", "/path/about/scratch", {
        year: f.get("year"), experience: f.get("experience"), interest: f.get("interest"), hoursPerWeek: Number(f.get("hoursPerWeek")),
      }));
    } catch (err) { setError(messageOf(err)); setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="space-y-7">
      {QUESTIONS.map((q) => (
        <fieldset key={q.name}><legend className="mb-2 font-bold">{q.label}</legend>
          <div className="grid gap-2 sm:grid-cols-2">{q.options.map(([value, label]) => (
            <label key={value} className={choice}><input type="radio" required name={q.name} value={value} defaultChecked={path.answers?.[q.name] === value} className="mt-1.5 size-4 accent-accent" />{label}</label>
          ))}</div>
        </fieldset>
      ))}
      <label className="block font-bold">How many hours a week are you free to learn?
        <input className={`${field} mt-1 max-w-32 font-normal`} type="number" inputMode="numeric" name="hoursPerWeek" min={1} max={60} step={1} required defaultValue={path.answers?.hoursPerWeek} />
      </label>
      <Problem>{error}</Problem>
      <Button busy={busy}>Save and see roles</Button>
    </form>
  );
}
