"use client";

import { motion } from "framer-motion";
import { CreditCard, Palette, Share2 } from "lucide-react";

const HOW_IT_WORKS_STEPS = [
  {
    number: "01",
    icon: CreditCard,
    title: "Choose your NFC card",
    description:
      "Select matte, dark, or branded smart cards and table stands equipped with NFC chips plus a printed QR code fallback.",
  },
  {
    number: "02",
    icon: Palette,
    title: "Personalize your digital business page",
    description:
      "Tailor your template, colors, logo, cover photo, WhatsApp, Google Reviews, social links, and contact details in minutes.",
  },
  {
    number: "03",
    icon: Share2,
    title: "Share your business with one tap",
    description:
      "Tap any modern smartphone to launch your page instantly — and update links anytime without reprinting or rewriting cards.",
  },
] as const;

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-16 overflow-x-clip border-b border-border/60 py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            How It Works
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            From physical card to digital action in three steps
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            Simple for customers, effortless for business owners. Every card connects directly to your managed page.
          </p>
        </div>

        <div className="relative mt-14 grid gap-6 md:grid-cols-3">
          {/* Subtle connector line on desktop */}
          <div
            className="pointer-events-none absolute left-[16%] right-[16%] top-12 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent md:block"
            aria-hidden="true"
          />

          {HOW_IT_WORKS_STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: index * 0.08 }}
                className="group relative flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md sm:p-7"
              >
                <div className="mb-6 flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-background text-primary shadow-xs transition-colors group-hover:border-primary/30 group-hover:bg-primary/10">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-xs font-semibold tracking-widest text-muted-foreground/70">
                    {step.number}
                  </span>
                </div>

                <h3 className="font-display text-lg font-semibold tracking-tight text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
