"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { HEAVY_CHUNK_LOADERS, PRELOAD_URLS } from "@/lib/assets";
import { cn } from "@/lib/utils";

const PreloadedCtx = createContext(false);
/** True once every asset + heavy chunk finished preloading (or session-cached). */
export const usePreloaded = () => useContext(PreloadedCtx);

/** Reveal choreography, shared with Hero: at 100% the curtain holds this
 *  long, then exits over PRELOAD_EXIT_S. Hero entrance delays are derived
 *  from these so content rises as the curtain uncovers it, not behind it. */
export const PRELOAD_HOLD_MS = 900;
export const PRELOAD_EXIT_S = 1.8;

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
      className="fixed inset-0 z-[100] bg-background min-h-20"
    >
      {/* Inner content drifts down + fades as the curtain exits (variant
          propagates from the PreloadProvider exit), so the panel reads as
          two layers moving apart rather than one flat card sliding away. */}
      <motion.div
        variants={{ exit: { y: 140, opacity: 0 } }}
        className="absolute right-6 bottom-6 text-right sm:right-10 sm:bottom-10"
      >
        <h1 aria-hidden className="mt-4 font-display text-[clamp(5rem,22vw,15rem)] leading-[0.85] tracking-tight text-foreground tabular-nums">
          {Math.round(progress)}
          <span className="text-accent text-[0.35em] align-top">%</span>
        </h1>
      </motion.div>
      {/* simple horizontal line across the screen */}
      <motion.div
        aria-hidden
        variants={{ exit: { y: 70, opacity: 0 } }}
        className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line"
      >
        <div
          // No CSS width transition: the JS ease in PreloadProvider already
          // drives this every frame — layering a transition on top makes
          // the bar lag and step behind the number.
          className="h-full bg-accent will-change-[width]"
          style={{ width: `${progress}%` }}
        />
      </motion.div>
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
  const [skipped, setSkipped] = useState(false);
  const doneRef = useRef(false);
  // Displayed % eases toward this target (see smoothing loop below), so the
  // count-up stays a smooth animation even when every asset is cache-warm
  // and the real tasks finish almost instantly.
  const targetRef = useRef(0);
  // Displayed value lives in a ref (not the loop closure) so a remount —
  // e.g. React StrictMode's double effect in dev — resumes from the current
  // number instead of rewinding to 0 and counting up a second time.
  const progressRef = useRef(0);
  // Set once we've preloaded in this session (see the finish handler). Read
  // here so a reload/back-nav skips the curtain entirely instead of replaying
  // the whole fetch-and-count. The `preloaded` class on <html> (see layout.tsx)
  // hides the curtain before hydration, so there is no flash either.
  const skipRef = useRef(false);

  useEffect(() => {
    let already = false;
    try {
      already = sessionStorage.getItem("mw-preloaded") === "1";
    } catch {
      /* private mode / storage disabled — always play the real load */
    }
    if (!already) return;
    skipRef.current = true;
    doneRef.current = true;
    progressRef.current = 100;
    targetRef.current = 100;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(100);
    setSkipped(true);
    setDone(true);
    setGone(true);
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // Time-based exponential ease (tau 220ms): the count-up takes the same
      // ~1s to settle at any refresh rate, instead of racing at 120Hz+.
      const dt = Math.min(now - last, 100);
      last = now;
      const target = targetRef.current;
      const p = progressRef.current;
      const next =
        Math.abs(target - p) < 0.05 ? target : p + (target - p) * (1 - Math.exp(-dt / 220));
      if (next !== p) {
        progressRef.current = next;
        setProgress(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (skipRef.current) return; // session-cached: don't re-fetch or re-count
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
      // Monotonic: a remounted effect restarts its own counter, and must
      // never drag the target (and the displayed %) back down.
      if (!doneRef.current)
        targetRef.current = Math.max(targetRef.current, (finished / total) * 99);
    };
    tasks.forEach((t) => {
      Promise.resolve()
        .then(t)
        .then(bump, bump);
    });

    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      targetRef.current = 100; // displayed % eases the rest of the way during the hold
      setDone(true);
      // Remember it for the session: the next load (reload, back-nav) skips the
      // curtain entirely instead of replaying the whole fetch-and-count.
      try {
        sessionStorage.setItem("mw-preloaded", "1");
      } catch {
        /* storage disabled — every load just plays the loader */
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
    if (!done || skipped) return; // skipped: the curtain is already gone
    document.documentElement.style.overflow = "";
    const t = window.setTimeout(() => setGone(true), reduce ? 60 : PRELOAD_HOLD_MS);
    return () => window.clearTimeout(t);
  }, [done, reduce, skipped]);

  return (
    <PreloadedCtx.Provider value={done}>
      {children}
      <AnimatePresence>
        {!gone && (
          <motion.div
            key="preloader"
            variants={
              {
                exit: reduce ? { opacity: 0 } : { y: "-100%" },
              } as Variants
            }
            exit="exit"
            transition={{ duration: skipped ? 0 : reduce ? 0.15 : PRELOAD_EXIT_S, ease: [0.76, 0, 0.24, 1] }}
            // fixed inset-0 on the panel itself is load-bearing: PreloadScreen
            // is fixed-inside, and a transformed ancestor becomes its
            // containing block — without a real box here the exit's -100%
            // resolves against height 0 and the curtain collapses instead
            // of sliding.
            className={cn("preloader-curtain fixed inset-0 will-change-transform", done && "pointer-events-none")}
          >
            <PreloadScreen progress={progress} done={done} />
          </motion.div>
        )}
      </AnimatePresence>
    </PreloadedCtx.Provider>
  );
}
