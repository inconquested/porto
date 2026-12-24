"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * PdfThumb — a lightweight first-page preview of a PDF, rendered with PDF.js.
 *
 * Nothing ships in the main bundle: `pdfjs-dist` is dynamic-imported the first
 * time a thumbnail actually scrolls into view (IntersectionObserver), and the
 * worker is served statically from /pdf.worker.min.mjs. Renders at the frame's
 * own width, capped at 2× DPR. Degrades to an empty framed box while loading or
 * if the render fails, so the caller's layout never shifts.
 */
export function PdfThumb({
  src,
  className,
  aspect = 4 / 3,
}: {
  src: string;
  className?: string;
  aspect?: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"idle" | "ready" | "error">("idle");

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    let cancelled = false;
    let destroy: (() => void) | undefined;

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        io.disconnect();
        void (async () => {
          try {
            const pdfjs = await import("pdfjs-dist");
            pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
            // pdfjs v6: teardown lives on the loading task — `PDFDocumentProxy`
            // no longer exposes destroy() (only cleanup()), so keep the task.
            const task = pdfjs.getDocument({ url: src });
            const doc = await task.promise;
            if (cancelled) {
              void task.destroy();
              return;
            }
            destroy = () => void task.destroy();

            const page = await doc.getPage(1);
            // Render at a fixed ~1100px on the long edge: crisp at any thumb size,
            // still one page — cheap. CSS object-contain then frames it.
            const base = page.getViewport({ scale: 1 });
            const scale = 1100 / Math.max(base.width, base.height);
            const viewport = page.getViewport({ scale });

            canvas.width = Math.floor(viewport.width);
            canvas.height = Math.floor(viewport.height);

            const ctx = canvas.getContext("2d");
            if (!ctx) return;
            await page.render({ canvasContext: ctx, canvas, viewport }).promise;
            if (!cancelled) setState("ready");
          } catch {
            if (!cancelled) setState("error");
          }
        })();
      },
      { rootMargin: "300px" },
    );
    io.observe(wrap);

    return () => {
      cancelled = true;
      io.disconnect();
      destroy?.();
    };
  }, [src]);

  return (
    <div
      ref={wrapRef}
      data-state={state}
      style={{ aspectRatio: String(aspect) }}
      className={cn("relative overflow-hidden bg-surface-2/40", className)}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity duration-500 data-[ready]:opacity-100"
        data-ready={state === "ready" ? "" : undefined}
      />
    </div>
  );
}
