import { useCallback, useEffect, useState } from "react";
import { Navigate, NavLink, Route, Routes } from "react-router-dom";
import { api, ApiError, messageOf, type User } from "./api";
import { LoadFailed, Loading, Problem, quiet } from "./ui";
import { PathProvider } from "./state";
import { AuthPage } from "./pages/AuthPage";
import { HomePage } from "./pages/HomePage";
import { MyPathPage } from "./pages/MyPathPage";
import { ExplorePage } from "./pages/ExplorePage";

const shell = "mx-auto w-full max-w-3xl px-5";

export function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [logoutError, setLogoutError] = useState("");

  const check = useCallback(() => {
    setError("");
    api<{ user: User }>("GET", "/auth/me").then((r) => setUser(r.user)).catch((e) => {
      if (e instanceof ApiError && e.status === 401) setUser(null);
      else setError(messageOf(e));
    });
  }, []);
  useEffect(check, [check]);
  useEffect(() => {
    const out = () => setUser(null);
    window.addEventListener("signed-out", out);
    return () => window.removeEventListener("signed-out", out);
  }, []);

  async function logout() {
    setLogoutError("");
    try { await api("POST", "/auth/logout"); setUser(null); } catch (e) { setLogoutError(messageOf(e)); }
  }

  if (error) return <main className={shell}><LoadFailed message={error} retry={check} /></main>;
  if (user === undefined) return <main className={shell}><Loading what="CareerCompass Pro" /></main>;
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<AuthPage key="login" mode="login" onDone={setUser} />} />
        <Route path="/signup" element={<AuthPage key="signup" mode="signup" onDone={setUser} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }
  return (
    <>
      <header className="border-b border-rule bg-white">
        <div className={`${shell} flex flex-wrap items-center justify-between gap-x-6 pt-2 sm:py-2`}>
          <span className="font-bold">CareerCompass Pro</span>
          <button className={`${quiet} sm:order-last`} onClick={logout}>Log out</button>
          <nav aria-label="Main" className="flex w-full gap-6 sm:w-auto">
            {[["/", "Home"], ["/path", "My Path"], ["/explore", "Explore"]].map(([to, label]) => (
              <NavLink key={to} to={to!} end className={({ isActive }) =>
                `flex min-h-11 items-center border-b-3 ${isActive ? "border-accent font-bold" : "border-transparent text-soft hover:text-ink"}`}>{label}</NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className={`${shell} pt-8 pb-20`}>
        <Problem>{logoutError}</Problem>
        <PathProvider key={user.email}>
          <Routes>
            <Route path="/" element={<HomePage name={user.name} />} />
            <Route path="/path" element={<MyPathPage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </PathProvider>
      </main>
    </>
  );
}
