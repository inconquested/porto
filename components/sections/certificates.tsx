"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "@phosphor-icons/react";
import { Corners, EASE_OUT, SectionHead, SectionShell } from "@/components/section";
import { PdfThumb } from "@/components/ui/pdf-thumb";

export type Certificate = {
  title: string;
  issuer: string;
  date: string;
  scope: string;
  id: string;
  file: string;
};

export type CertificateProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  verify: string;
  lists: Certificate[];
};

export function CertificateSection({ certificate }: { certificate: CertificateProps }) {
  const reduce = useReducedMotion();
  const { lists } = certificate;

  return (
    <SectionShell id="certificate">
      <SectionHead
        title={certificate.title}
        subtitle={certificate.subtitle}
        eyebrow={certificate.eyebrow}
        id="certificate-heading"
      />

      <ul className="mt-16 grid list-none grid-cols-1 gap-6 md:mt-20 sm:grid-cols-2">
        {lists.map((c, i) => {
          const href = encodeURI(`/certificates/${c.file}`);
          return (
          <motion.li
            key={`${c.title}-${c.id}`}
            initial={reduce ? false : { opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, delay: Math.min(i * 0.05, 0.3), ease: EASE_OUT }}
            className="relative"
          >
            <Corners />
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${certificate.verify}: ${c.title}`}
              className="group bezel block h-full focus-visible:outline-none"
            >
              <div className="glass flex h-full flex-col rounded-xl p-6 transition-colors duration-300 group-hover:border-accent/40 md:p-8">
                <PdfThumb
                  src={href}
                  className="mb-6 rounded-lg border border-line transition-colors duration-300 group-hover:border-accent/30"
                />

                <div className="flex items-baseline justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                  <span>{c.issuer}</span>
                  <span className="shrink-0 text-accent/80">{c.date}</span>
                </div>

                <h3 className="mt-4 font-display text-2xl leading-tight tracking-tight text-foreground md:text-[1.7rem]">
                  {c.title}
                </h3>

                {c.scope ? (
                  <p className="mt-3 font-mono text-xs tracking-wide text-accent/90">{c.scope}</p>
                ) : null}

                <div className="mt-auto flex flex-col pt-6">
                  {c.id ? (
                    <p className="truncate font-mono text-xs tracking-wide text-muted-foreground opacity-70">{c.id}</p>
                  ) : null}
                  <span className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.16em] text-accent accent-glow">
                    {certificate.verify}
                    <ArrowUpRight
                      weight="bold"
                      className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </span>
                </div>
              </div>
            </a>
          </motion.li>
          );
        })}
      </ul>
    </SectionShell>
  );
}
