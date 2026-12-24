"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { BracketButton, EASE_OUT, Subtitle } from "@/components/section";
import { LoadLineFallback, usePreloaded } from "@/components/preloader";

const PixelBlast = dynamic(() => import("@/components/PixelBlast"), {
  ssr: false,
  loading: () => <LoadLineFallback />,
});

/** Mounts only after PreloadProvider finished fetching this chunk, so the
 *  WebGL canvas is warm before the preloader reveals the page — no pop-in. */
function PixelBlastDeferred() {
  const preloaded = usePreloaded();
  if (!preloaded) return null;
  return (
    <PixelBlast
      variant="diamond"
      pixelSize={4}
      patternDensity={0.9}
      pixelSizeJitter={0.5}
      color="#6366f1"
      speed={0.5}
      enableRipples
      rippleIntensityScale={0.8}
      edgeFade={0.4}
      className="absolute inset-0"
      style={{ position: "absolute", inset: 0 }}
    />
  );
}

export function Hero({ hero }: { hero: { main: string; subtitle: string; cta: string } }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const isCoarse = typeof window !== "undefined" ? window.matchMedia("(pointer: coarse)").matches : false;
  const disableParallax = !!reduce || isCoarse;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const fgOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const fgY = useTransform(scrollYProgress, [0, 0.6], [0, -60]);

  return (
    <section ref={ref} id="home" className="relative flex min-h-[100dvh] items-center overflow-hidden px-6">
      {!reduce && <PixelBlastDeferred />}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(72% 68% at 28% 44%, color-mix(in oklab, var(--background) 82%, transparent) 0%, transparent 72%)" }}
      />
      <motion.div style={disableParallax ? undefined : { opacity: fgOpacity, y: fgY }} className="relative mx-auto w-full max-w-6xl">
        <div className="max-w-3xl">
          <motion.h1
            initial={reduce ? false : { y: 14 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.08 }}
            className="font-display text-[clamp(2.75rem,8.5vw,5.5rem)] leading-[0.95] tracking-tight [text-wrap:balance] will-change-transform"
            style={{ opacity: 1 }}
          >
            {hero.main}
          </motion.h1>
          <Subtitle text={hero.subtitle} className="mt-6 max-w-[56ch]" />
          <div className="mt-6 flex flex-wrap gap-2" aria-label="At a glance">
            <span className="chip text-accent">3 shipped systems</span>
            <span className="chip">Fullstack → AI</span>
            <span className="chip">Cimahi · Remote-ready</span>
            <span className="chip">Next.js · Laravel · Flutter</span>
          </div>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.22 }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <BracketButton href="#project" reduce={reduce}>
              {hero.cta}
            </BracketButton>
            <a href="#about" className="pill border border-line px-5 py-2.5 text-foreground/70 transition-colors hover:border-accent/30 hover:text-foreground">
              <span aria-hidden className="text-accent">·</span> Who I am
            </a>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
