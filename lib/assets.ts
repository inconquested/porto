import { TECH_LOGOS } from "@/lib/tech-logos";

/** Temporary per-project cover art (public/images/), keyed by project slug. */
export const PROJECT_IMAGES: Record<string, string> = {
  veritas: "/images/veritas.png",
  electa: "/images/electa.png",
  rosa: "/images/rosa.png",
};

/** Every static asset the single page can paint — preloaded behind the
 *  preloader on first load so nothing pops in lazily while scrolling. */
export const WORK_IMAGES: readonly string[] = Object.values(PROJECT_IMAGES);

const logoUrls = [...new Set(Object.values(TECH_LOGOS).flatMap((l) => (l.themed ? [`/logos/${l.slug}-light.svg`, `/logos/${l.slug}-dark.svg`] : [`/logos/${l.slug}.svg`])))];


/** URLs — warms the HTTP cache for project covers, <img>/logos. */
export const PRELOAD_URLS: readonly string[] = [...WORK_IMAGES, "/images/profile.jpeg", "/logo.svg", "/favicon.svg", ...logoUrls];

/** Heavy JS chunks kept out of the initial bundle — fetched during preload. */
export const HEAVY_CHUNK_LOADERS: readonly (() => Promise<unknown>)[] = [
  () => import("@/components/PixelBlast"),
];
