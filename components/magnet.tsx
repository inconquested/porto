"use client";

import { useEffect } from "react";

/**
 * Magnet — makes real buttons lean very slightly toward the pointer.
 *
 * One delegated pointermove listener (no per-element handlers, no React state,
 * nothing on the hot path). It writes the standalone CSS `translate` property —
 * NOT `transform` — so it composes with, and never clobbers, the `transform`
 * that framer-motion / `active:scale` already drive on those elements.
 *
 * Scope is deliberately narrow (per feedback): only `<button>` elements that
 * *act* as a button. Toggles (theme, locale, menu — anything with aria-pressed /
 * aria-expanded / role switch) are excluded, as are anchors and images. A
 * `[data-magnet]` opt-in overrides the exclusions.
 *
 * Deliberately subtle but perceptible: the pull is capped at 3px.
 * Skipped for touch and reduced-motion, where the native feel stays intact.
 */
const SELECTOR = [
  "[data-magnet]",
  'button:not([aria-expanded]):not([aria-pressed]):not([role="switch"]):not([data-no-magnet])',
].join(",");
const PULL = 0.14; // fraction of the centre distance kept
const MAX = 3; // px — hard cap

export function Magnet() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    let current: HTMLElement | null = null;
    const release = () => {
      if (current) current.style.translate = "";
      current = null;
    };

    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.(SELECTOR) as HTMLElement | null;
      if (!el) {
        release();
        return;
      }
      if (el !== current) {
        release();
        current = el;
      }
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const x = Math.max(-MAX, Math.min(MAX, dx * PULL));
      const y = Math.max(-MAX, Math.min(MAX, dy * PULL));
      el.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", release, { passive: true });
    document.addEventListener("pointerleave", release);
    return () => {
      release();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", release);
      document.removeEventListener("pointerleave", release);
    };
  }, []);

  return null;
}
