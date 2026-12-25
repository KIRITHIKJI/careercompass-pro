import { useState, type FormEvent } from "react";
import { api, messageOf, type PathData, type Role } from "../api";
import { usePath } from "../state";
import { Button, Problem, choice } from "../ui";

export function RoleStage({ onSaved }: { onSaved: (p: PathData) => void }) {
  const { path, catalog } = usePath();
  const [roleId, setRoleId] = useState(path.role?.id ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const reasons = new Map(path.suggestions.map((s) => [s.roleId, s.reason]));
  const suggested = path.suggestions.flatMap((s) => catalog.roles.filter((r) => r.id === s.roleId));
  const others = catalog.roles.filter((r) => !reasons.has(r.id));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!roleId) { setError("Choose a role to continue."); return; }
    setBusy(true); setError("");
    try { onSaved(await api<PathData>("PUT", "/path/role", { roleId })); } catch (err) { setError(messageOf(err)); setBusy(false); }
  }
  const option = (r: Role) => (
    <label key={r.id} className={choice}>
      <input type="radio" name="role" className="mt-1.5 size-4 shrink-0 accent-accent" checked={roleId === r.id} onChange={() => setRoleId(r.id)} />
      <span><span className="block font-bold">{r.name}</span><span className="block text-soft">{r.summary}</span>
        {reasons.has(r.id) && <span className="mt-1 block">{reasons.get(r.id)}</span>}</span>
    </label>
  );
  return (
    <form onSubmit={submit} className="space-y-6">
      {suggested.length > 0 && <fieldset className="space-y-2"><legend className="mb-2 font-bold">Suggested for you</legend>{suggested.map(option)}</fieldset>}
      <fieldset className="space-y-2"><legend className="mb-2 font-bold">{suggested.length ? "Other roles" : "Which role are you aiming for?"}</legend>{others.map(option)}</fieldset>
      <p className="text-soft">You can change this later without losing your progress.</p>
      <Problem>{error}</Problem>
      <Button busy={busy}>Save role</Button>
    </form>
  );
}
