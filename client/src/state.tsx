import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, messageOf, type Catalog, type PathData } from "./api";
import { Loading, LoadFailed } from "./ui";

interface PathState { path: PathData; catalog: Catalog; setPath: (p: PathData) => void }
const Ctx = createContext<PathState | null>(null);

export function usePath() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePath needs PathProvider");
  return v;
}

/** Loads the student's own path. Remounted for each login, so nothing carries over between accounts. */
export function PathProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState<PathData | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    Promise.all([api<PathData>("GET", "/path"), api<Catalog>("GET", "/catalog")])
      .then(([p, c]) => { setPath(p); setCatalog(c); })
      .catch((e) => setError(messageOf(e)));
  }, []);
  useEffect(load, [load]);
  if (error) return <LoadFailed message={error} retry={load} />;
  if (!path || !catalog) return <Loading what="your path" />;
  return <Ctx value={{ path, catalog, setPath }}>{children}</Ctx>;
}
