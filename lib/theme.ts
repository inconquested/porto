"use client";

/**
 * Theme is a DOM concern: a single class on <html>, seeded pre-paint by the
 * inline script in app/layout.tsx. There is no root provider and no central
 * wipe — a provider holding the value re-rendered the whole app (and Lenis)
 * on every switch, and `startViewTransition` froze + rasterised the entire
 * document into two snapshots. Both blocked the main thread mid-flip.
 *
 * Now the flip is just the class toggle. An earlier version let every
 * element's own `transition-colors` crossfade the palette, but that made the
 * browser run hundreds of simultaneous transitions (~1s of main-thread work,
 * INP ~1.9s under throttle). `toggleTheme` instead suppresses transitions for
 * the single frame of the swap so it is one restyle+repaint (see globals.css).
 *
 * Components that need the current value subscribe with `useTheme()` (a
 * `useSyncExternalStore` over this tiny module store), so a switch
 * re-renders only the toggle buttons and nothing else.
 */
import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Read straight from the DOM so it can never drift from what's painted. */
function getSnapshot(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerSnapshot(): Theme {
  return "light";
}

/** Flip the theme. Suppress per-element transitions for the one frame of the
 *  swap so the browser does a single restyle+repaint instead of animating
 *  hundreds of elements at once (that transition storm was the main-thread
 *  cost behind the toggle's high INP). The flag is dropped the frame after the
 *  repaint, so hover/entrance transitions are unaffected. */
export function toggleTheme() {
  const root = document.documentElement;
  const next: Theme = root.classList.contains("dark") ? "light" : "dark";
  root.classList.add("theme-flip");
  root.classList.toggle("dark", next === "dark");
  try {
    localStorage.setItem("theme", next);
  } catch {
    /* private mode — the class is still applied for this session */
  }
  // Two frames: the first carries the suppressed restyle+repaint, the second
  // (already past that paint) re-enables transitions for everything else.
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-flip")));
  emit();
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { theme, toggleTheme };
}
