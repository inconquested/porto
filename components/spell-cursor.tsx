"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";

const GLYPHS = ["✦", "✧", "⋆", "✴", "+", "·"];
const POOL = 22; // recycled sparks — no allocation on the hot path
const STEP = 22; // min pointer travel (px) between sparks

/* Elements that should make the cursor "bloom" (grow) when hovered. */
const HOT_SELECTOR = 'a, button, [role="button"], input, textarea, select, label, summary, [data-cursor="hot"]';

/**
 * SpellCursor — a themed "magicworks" cursor that replaces the native pointer
 * with a solid arrowhead (rounded triangle, slightly concave back edge, thick
 * crisp outline) trailing a wand-trail of rune sparks. Pointer-fine devices
 * only; disabled for touch and prefers-reduced-motion, where the native cursor
 * stays.
 *
 * The shape lags the pointer a touch and leans into its own velocity, so it
 * carries a little inertia without behaving like a toy. Positions/rotation are
 * driven with gsap.quickTo (no React state on the hot path); the native cursor
 * is hidden via the .cursor-magic class.
 */
export function SpellCursor() {
  const layerRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const arrow = arrowRef.current;
    if (!layer || !arrow) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    // Replace the OS cursor everywhere while this custom one is active.
    document.documentElement.classList.add("cursor-magic");

    const sparks: HTMLSpanElement[] = [];
    for (let i = 0; i < POOL; i++) {
      const s = document.createElement("span");
      s.className =
        "absolute left-0 top-0 select-none font-mono text-accent accent-glow will-change-transform";
      s.style.opacity = "0";
      layer.appendChild(s);
      sparks.push(s);
    }

    // Position trails a touch (inertia); rotation faces the direction of travel.
    const ax = gsap.quickTo(arrow, "x", { duration: 0.32, ease: "power3.out" });
    const ay = gsap.quickTo(arrow, "y", { duration: 0.32, ease: "power3.out" });
    const arot = gsap.quickTo(arrow, "rotation", { duration: 0.24, ease: "power2.out" });

    let idx = 0;
    let lastX = 0;
    let lastY = 0;
    let primed = false;
    let hot = false;
    let idle = 0;
    let rest = 0; // unwrapped rotation target (deg); 0 = neutral, tip up-left
    let rot = 0; // current rotation (deg), so sparks emit from the leaned back edge

    const emit = (x: number, y: number, big: boolean) => {
      const el = sparks[idx];
      idx = (idx + 1) % POOL;
      // Sparks come out of the BACK of the arrow (the concave edge, down-right of
      // the tip), never the front — so they read as a trail left behind.
      const a = ((45 + rot) * Math.PI) / 180; // shape's back normal, leaned (rot 0 → down-right)
      const ox = x + Math.cos(a) * 11;
      const oy = y + Math.sin(a) * 11;
      el.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.style.fontSize = `${big ? 20 : 10 + Math.random() * 8}px`;
      gsap.killTweensOf(el);
      gsap.set(el, {
        x: ox,
        y: oy,
        xPercent: -50,
        yPercent: -50,
        scale: 0.4,
        opacity: big ? 1 : 0.9,
        rotation: Math.random() * 90 - 45,
      });
      // Drift further along the same back direction + a little spread.
      gsap.to(el, {
        x: ox + Math.cos(a) * (14 + Math.random() * 20) + (Math.random() * 16 - 8),
        y: oy + Math.sin(a) * (14 + Math.random() * 20) + (Math.random() * 16 - 8),
        scale: big ? 1.6 : 1.2,
        opacity: 0,
        rotation: `+=${Math.random() * 80 - 40}`,
        duration: 0.8 + Math.random() * 0.5,
        ease: "power2.out",
      });
    };

    const setHot = (next: boolean) => {
      if (next === hot) return;
      hot = next;
      gsap.to(arrow, {
        scale: next ? 1.22 : 1,
        duration: next ? 0.42 : 0.3,
        ease: next ? "back.out(1.7)" : "power3.out", // gentle spring bloom
      });
    };

    const onMove = (e: PointerEvent) => {
      if (!primed) {
        primed = true;
        lastX = e.clientX;
        lastY = e.clientY;
        gsap.set(arrow, { x: e.clientX, y: e.clientY });
        gsap.to(arrow, { opacity: 1, duration: 0.25 });
      }

      // Face the direction of travel — a little ship on a 2D plane. The shape
      // rests pointing up-left (225° screen), so rotation = heading − 225°.
      // Unwrap to the shortest turn so a swirl never spins the long way round.
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (dx * dx + dy * dy > 9) {
        const heading = (Math.atan2(dy, dx) * 180) / Math.PI; // 0 = right, 90 = down
        let raw = heading - 225 - rest;
        while (raw > 180) raw -= 360;
        while (raw < -180) raw += 360;
        rest += raw;
      }
      rot = rest;
      arot(rest);
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        // Right the ship when the pointer settles.
        let back = -rest;
        while (back > 180) back -= 360;
        while (back < -180) back += 360;
        rest += back;
        rot = rest;
        arot(rest);
      }, 200);

      ax(e.clientX);
      ay(e.clientY);

      const target = e.target as Element | null;
      setHot(!!target?.closest?.(HOT_SELECTOR));

      if (dx * dx + dy * dy < STEP * STEP) return;
      lastX = e.clientX;
      lastY = e.clientY;
      emit(e.clientX, e.clientY, false);
    };

    // a brighter burst + arrow pulse on click — a little cast
    const onDown = (e: PointerEvent) => {
      gsap.fromTo(
        arrow,
        { scale: hot ? 1.22 : 1 },
        { scale: hot ? 1.12 : 0.82, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.inOut" },
      );
      for (let i = 0; i < 6; i++) emit(e.clientX, e.clientY, i === 0);
    };

    // Hide the follower when the pointer leaves the window.
    const onLeave = () => gsap.to(arrow, { opacity: 0, duration: 0.2 });
    const onEnter = () => gsap.to(arrow, { opacity: 1, duration: 0.2 });

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("pointerenter", onEnter);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("pointerenter", onEnter);
      document.documentElement.classList.remove("cursor-magic");
      window.clearTimeout(idle);
      gsap.killTweensOf([arrow, ...sparks]);
      sparks.forEach((s) => s.remove());
    };
  }, []);

  return (
    <>
      <div
        ref={layerRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-200 overflow-hidden"
      />
      <div ref={arrowRef} aria-hidden="true" className="magic-cursor magic-cursor--arrow">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          {/* Soft, convex rounded-triangle arrowhead: bulging sides, rounded
              corners, a slightly concave back edge below the tucked tip. */}
          <path d="M16 2.6c1.5 0 2.8.9 3.4 2.3Q24.6 13.3 26.6 22.8c.9 2.2-.1 4.1-2.4 3.9l-6.9-2.1c-.9-.3-1.9-.3-2.8 0l-6.9 2.1c-2.3.2-3.3-1.7-2.4-3.9Q7.4 13.3 12.4 4.9C13.2 3.5 14.5 2.6 16 2.6Z" />
        </svg>
      </div>
    </>
  );
}
