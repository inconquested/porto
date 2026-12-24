"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { SectionHead, SectionShell } from "@/components/section";

export type EducationProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  lists: { title: string; subtitle: string; description: string };
};

type EducationBeatProps = {
  progress: MotionValue<number>;
  start: number;
  end: number;
  title: string;
  copy: string;
  label: string;
  index: number;
};

function EducationBeat({ progress, start, end, title, copy, label, index }: EducationBeatProps) {
  const opacity = useTransform(progress, [start, start + 0.08, end - 0.08, end], [0, 1, 1, 0]);
  const rotateY = useTransform(progress, [start, end], [index === 0 ? 24 : -24, index === 2 ? 16 : 0]);
  const x = useTransform(progress, [start, end], [index === 0 ? 90 : -90, 0]);
  const z = useTransform(progress, [start, end], [-120, 24]);
  const reduce = useReducedMotion();

  return (
    <motion.article
      aria-label={label}
      className={`education-beat education-beat--${index} flex flex-col justify-between rounded-[1.35rem] border border-white/12 p-6 text-white md:p-9 ${reduce ? "education-beat--reduced" : "absolute inset-0"}`}
      style={reduce ? undefined : { opacity, rotateY, x, z, transformOrigin: index === 0 ? "left center" : "right center", transformStyle: "preserve-3d" }}
    >
      <div className="education-beat__top flex items-start justify-between gap-6">
        <p className="max-w-[18ch] font-mono text-[10px] uppercase leading-relaxed tracking-[0.2em] text-white/65 md:text-xs">{label}</p>
        <span aria-hidden className="education-beat__signal mt-1 size-2 shrink-0 rounded-full bg-accent" />
      </div>
      <div className="education-beat__copy max-w-xl">
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.22em] text-accent">{title}</p>
        <p className="max-w-[48ch] text-base leading-relaxed text-white/78 md:text-lg">{copy}</p>
      </div>
    </motion.article>
  );
}

export function EducationSection({ education }: { education: EducationProps }) {
  const sequenceRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sequenceRef,
    offset: ["start start", "end end"],
  });
  const progressScale = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const scenes = [
    { start: 0, end: 0.38, label: education.lists.subtitle, title: education.title, copy: education.lists.subtitle },
    { start: 0.31, end: 0.72, label: education.lists.title, title: education.lists.title, copy: education.subtitle },
    { start: 0.64, end: 1, label: education.subtitle, title: education.lists.title, copy: education.lists.description },
  ];

  return (
    <SectionShell id="education">
      <SectionHead title={education.title} subtitle={education.subtitle} eyebrow={education.eyebrow} id="education-heading" />

      <div
        ref={sequenceRef}
        className={`education-sequence relative mt-12 ${reduce ? "education-sequence--reduced" : "h-[260svh] md:mt-20 md:h-[300svh]"}`}
      >
        <div className={`education-sequence__stage flex min-h-[76svh] flex-col overflow-hidden rounded-[1.75rem] border border-line md:min-h-[74svh] md:flex-row ${reduce ? "" : "sticky top-20 md:top-24"}`}>
          <div className="education-sequence__identity relative z-[1] flex flex-col justify-between p-7 md:w-[38%] md:p-10 lg:p-14">
            <div>
              <p className="mb-6 font-mono text-[10px] uppercase tracking-[0.22em] text-accent">{education.lists.subtitle}</p>
              <h3 className="max-w-[11ch] font-display text-[clamp(2.5rem,5vw,5rem)] leading-[0.94] tracking-[-0.05em]">{education.lists.title}</h3>
            </div>
            <div className="mt-10">
              <div aria-hidden className="mb-3 h-px w-full bg-line">
                <motion.span className="education-sequence__progress block h-full origin-left bg-accent" style={reduce ? { scaleX: 1 } : { scaleX: progressScale }} />
              </div>
              <p className="max-w-[28ch] text-sm leading-relaxed text-muted-foreground md:text-base">{education.lists.description}</p>
            </div>
          </div>

          <div className="education-sequence__deck relative z-[1] min-h-[440px] flex-1 [perspective:1400px] md:min-h-0 md:p-8">
            <div aria-hidden className="education-sequence__paper-stack absolute inset-x-8 bottom-8 top-8 hidden md:block" />
            <div className={reduce ? "education-sequence__beats education-sequence__beats--reduced" : "education-sequence__beats absolute inset-5 md:inset-8"}>
              {scenes.map((scene, index) => (
                <EducationBeat key={`${scene.title}-${index}`} progress={scrollYProgress} {...scene} index={index} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </SectionShell>
  );
}
