import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, messageOf, type User } from "../api";
import { Button, Problem, field, quiet } from "../ui";

export function AuthPage({ mode, onDone }: { mode: "login" | "signup"; onDone: (u: User) => void }) {
  const signup = mode === "signup";
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setError("");
    try {
      onDone((await api<{ user: User }>("POST", `/auth/${mode}`, form)).user);
    } catch (err) { setError(messageOf(err)); setBusy(false); }
  }

  return (
    <main className="mx-auto max-w-md px-5 py-12">
      <p className="font-bold text-accent">CareerCompass Pro</p>
      <h1 className="mt-2">{signup ? "Create your free account" : "Log in"}</h1>
      <p className="mt-3 text-soft">A free, step-by-step path to getting ready for your first job.</p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        {signup && <label className="block font-bold">Name<input className={`${field} mt-1 font-normal`} name="name" autoComplete="name" required maxLength={80} /></label>}
        <label className="block font-bold">Email<input className={`${field} mt-1 font-normal`} name="email" type="email" autoComplete="email" required /></label>
        <div>
          <label className="block font-bold">Password
            <input className={`${field} mt-1 font-normal`} name="password" type="password" required minLength={signup ? 8 : undefined}
              autoComplete={signup ? "new-password" : "current-password"} aria-describedby={signup ? "pw-help" : undefined} />
          </label>
          {signup && <p id="pw-help" className="mt-1 text-soft">Use at least 8 characters.</p>}
        </div>
        <Problem>{error}</Problem>
        <Button busy={busy}>{signup ? "Create account" : "Log in"}</Button>
      </form>
      <p className="mt-8">{signup ? "Already have an account? " : "New here? "}
        <Link className={quiet} to={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Create an account"}</Link>
      </p>
    </main>
  );
}
