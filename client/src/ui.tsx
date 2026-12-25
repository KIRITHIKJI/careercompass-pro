import type { ButtonHTMLAttributes, ReactNode } from "react";

export const primary = "inline-flex min-h-12 items-center justify-center rounded-md bg-accent px-6 py-2.5 font-bold text-white hover:bg-ink disabled:opacity-60";
export const quiet = "min-h-11 font-bold text-accent underline underline-offset-4 hover:text-ink";
export const field = "block min-h-12 w-full rounded-md border border-soft bg-white px-3 py-2";
export const choice = "flex min-h-12 items-start gap-3 rounded-md border border-rule bg-white px-4 py-3 has-checked:border-accent has-checked:bg-tint";

export function Button({ busy, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return <button className={primary} disabled={busy || rest.disabled} {...rest}>{busy ? "Please wait…" : children}</button>;
}
export function Problem({ children }: { children?: ReactNode }) {
  return <div role="alert">{children && <p className="border-l-4 border-problem pl-3 font-bold text-problem">{children}</p>}</div>;
}
export function Loading({ what }: { what: string }) {
  return <p role="status" className="py-10 text-soft">Loading {what}…</p>;
}
export function LoadFailed({ message, retry }: { message: string; retry: () => void }) {
  return <div className="space-y-5 py-10"><Problem>{message}</Problem><button className={primary} onClick={retry}>Try again</button></div>;
}
