"use client";
import { createContext, useContext } from "react";

const Ctx = createContext(false); // always SSR/prerendered — see layout.tsx

/** RenderModeProvider — retained for API compat. The page is prerendered in
 *  full and every asset is warmed by <PreloadProvider> before reveal, so
 *  there is no CSR/mobile deferral path anymore. */
export function RenderModeProvider({ children }: { children: React.ReactNode }) {
  return <Ctx.Provider value={false}>{children}</Ctx.Provider>;
}

export const useIsCSR = () => useContext(Ctx);

/** CSRDefer — now a passthrough: children render with the prerendered page.
 *  `fallback` is accepted for call-site compat but never shown, because the
 *  global preloader (line + big %) covers the whole first load. */
export function CSRDefer({ children }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  return <>{children}</>;
}
