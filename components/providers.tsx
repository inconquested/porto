"use client";
import { ReactLenis } from "lenis/react";
import "lenis/dist/lenis.css";
import { useEffect, useState } from "react";
export function Providers({ children }: { children: React.ReactNode }) {
  const [smooth, setSmooth] = useState(true);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const saveData = (navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSmooth(!reduce && !saveData && !(coarse && window.innerWidth < 768));
  }, []);
  return smooth ? (
    <ReactLenis root options={{ lerp: 0.1, duration: 1.2, smoothWheel: true, anchors: true }}>
      {children}
    </ReactLenis>
  ) : (
    <>{children}</>
  );
}
