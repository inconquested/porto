"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Corners, DecodeText, EASE_OUT, SectionHead, SectionShell } from "@/components/section";

export type EducationProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  lists: { title: string; subtitle: string; description: string };
};

export function EducationSection({ education }: { education: EducationProps }) {
  const reduce = useReducedMotion();
  const { lists } = education;
  return (
    <SectionShell id="education">
      <SectionHead title={education.title} subtitle={education.subtitle} eyebrow={education.eyebrow} id="education-heading" />
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 26 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-90px" }}
        transition={{ duration: 0.7, ease: EASE_OUT }}
        className="relative mt-16 md:mt-20"
      >
        <Corners />
        <div className="bezel">
          <div className="glass rounded-xl p-8 md:p-12 lg:p-14">
            <h3 className="font-display text-4xl leading-none tracking-tight md:text-5xl">
              <DecodeText text={lists.title} />
            </h3>
            <p className="mt-3 font-mono text-sm tracking-wide text-accent md:text-base">{lists.subtitle}</p>
            <p className="mt-6 max-w-[65ch] text-lg font-light leading-relaxed text-muted-foreground md:text-xl">{lists.description}</p>
          </div>
        </div>
      </motion.div>
    </SectionShell>
  );
}
