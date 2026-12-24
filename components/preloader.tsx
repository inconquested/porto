"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HEAVY_CHUNK_LOADERS, PRELOAD_URLS } from "@/lib/assets";
import { cn } from "@/lib/utils";

const PreloadedCtx = createContext(false);
/** True once every asset + heavy chunk finished preloading (or session-cached). */
export const usePreloaded = () => useContext(PreloadedCtx);

const SESSION_KEY = "magic:preloaded";
const MIN_MS = 700; // let the percentage read as intentional, not a flash
const MAX_MS = 9000; // never trap the user behind the loader on a bad network

/** Presentational loader: full-width horizontal line + big percentage heading. */
export function PreloadScreen({ progress, done = false }: { progress: number; done?: boolean }) {
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
      aria-label={`Loading ${Math.round(progress)}%`}
      className="fixed inset-0 z-[100] bg-background"
    >
      <div className="absolute right-6 bottom-6 text-right sm:right-10 sm:bottom-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted-foreground">Magicworks — loading everything</p>
        <h1 aria-hidden className="mt-4 font-display text-[clamp(5rem,22vw,15rem)] leading-[0.85] tracking-tight text-foreground tabular-nums">
          {Math.round(progress)}
          <span className="text-accent text-[0.35em] align-top">%</span>
        </h1>
      </div>
      {/* simple horizontal line across the screen */}
      <div aria-hidden className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line">
        <div
          className="h-full bg-accent transition-[width] duration-200 ease-out will-change-[width]"
          style={{ width: `${progress}%` }}
        />
      </div>
      <span className="sr-only" aria-live="polite">
        {done ? "Loaded" : `Loading ${Math.round(progress)} percent`}
      </span>
    </div>
  );
}

/** Creeping indeterminate variant for Suspense/dynamic fallbacks (real % unknown). */
export function LoadLineFallback() {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setP((v) => Math.min(90, v + (90 - v) * 0.02 + 0.15));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <PreloadScreen progress={p} />;
}

async function loadImage(url: string) {
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    /* SVG decode rejects in some engines; the fetch itself warmed the cache */
  }
}

export function PreloadProvider({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    if (sessionStorage.getItem(SESSION_KEY)) {
      doneRef.current = true;
      const raf = requestAnimationFrame(() => {
        setProgress(100);
        setDone(true);
        setGone(true);
      });
      return () => cancelAnimationFrame(raf);
    }
    const started = performance.now();
    document.documentElement.style.overflow = "hidden";

    let finished = 0;
    const tasks: (() => Promise<unknown>)[] = [
      ...PRELOAD_URLS.map((u) => () => loadImage(u)),
      ...HEAVY_CHUNK_LOADERS.map((load) => load),
      () => document.fonts.ready,
      () =>
        Promise.all([
          document.fonts.load('400 16px "Manrope"'),
          document.fonts.load('16px "JetBrains Mono"'),
        ]).catch(() => undefined),
      () =>
        new Promise<void>((r) => {
          if (document.readyState === "complete") r();
          else window.addEventListener("load", () => r(), { once: true });
        }),
    ];
    const total = tasks.length;
    const bump = () => {
      finished++;
      if (!doneRef.current) setProgress((finished / total) * 99);
    };
    tasks.forEach((t) => {
      Promise.resolve()
        .then(t)
        .then(bump, bump);
    });

    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      setProgress(100);
      setDone(true);
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        /* private mode — next visit just preloads again */
      }
    };
    const poll = window.setInterval(() => {
      const elapsed = performance.now() - started;
      if (finished >= total && elapsed >= MIN_MS) finish();
      else if (elapsed >= MAX_MS) finish();
    }, 60);

    return () => {
      window.clearInterval(poll);
      document.documentElement.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (!done) return;
    document.documentElement.style.overflow = "";
    const t = window.setTimeout(() => setGone(true), reduce ? 60 : 650);
    return () => window.clearTimeout(t);
  }, [done, reduce]);

  return (
    <PreloadedCtx.Provider value={done}>
      {children}
      <AnimatePresence>
        {!gone && (
          <motion.div
            key="preloader"
            exit={reduce ? { opacity: 0 } : { y: "-100%" }}
            transition={{ duration: reduce ? 0.15 : 0.6, ease: [0.76, 0, 0.24, 1] }}
            className={cn(done && "pointer-events-none")}
          >
            <PreloadScreen progress={progress} done={done} />
          </motion.div>
        )}
      </AnimatePresence>
    </PreloadedCtx.Provider>
  );
}
