"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ChevronRight,
  Globe,
  MessageCircle,
  Nfc,
  QrCode,
  RefreshCw,
  Smartphone,
  Sparkles,
  Star,
  Wifi,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    id: 0,
    short: "Tap card",
    label: "1. Tap NFC card",
    caption: "Customer holds a phone near your physical smart card — or scans the QR fallback.",
  },
  {
    id: 1,
    short: "Open page",
    label: "2. Page reveals",
    caption: "Your custom-branded digital business page opens instantaneously in the browser.",
  },
  {
    id: 2,
    short: "One-tap action",
    label: "3. Connect & act",
    caption: "WhatsApp, Google Reviews, Instagram, and your website — all one tap away.",
  },
] as const;

const TRUST_BADGES = [
  { icon: Nfc, label: "NFC + QR fallback" },
  { icon: Smartphone, label: "Works on iOS & Android" },
  { icon: RefreshCw, label: "Instant updates" },
  { icon: Sparkles, label: "Zero app required" },
] as const;

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const DEMO_ACTIONS = [
  {
    icon: MessageCircle,
    label: "Chat on WhatsApp",
    sub: "Direct message",
    accent: "text-emerald-500",
    bg: "bg-emerald-500/12",
  },
  {
    icon: Star,
    label: "Google Reviews",
    sub: "Share feedback",
    accent: "text-amber-500",
    bg: "bg-amber-500/12",
  },
  {
    icon: InstagramIcon,
    label: "Instagram",
    sub: "@casadarna",
    accent: "text-pink-500",
    bg: "bg-pink-500/12",
  },
  {
    icon: Globe,
    label: "Visit Website",
    sub: "Menu & bookings",
    accent: "text-indigo-500",
    bg: "bg-indigo-500/12",
  },
] as const;

export function HeroSection() {
  const [activeStep, setActiveStep] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);

  React.useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % STEPS.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const handleSelectStep = (idx: number) => {
    setActiveStep(idx);
    setIsPaused(true);
  };

  return (
    <section className="relative overflow-x-clip border-b border-border/60 pt-12 pb-16 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-28">
      {/* Background aesthetic */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="grid-bg absolute inset-0 opacity-55 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_55%,transparent_100%)]" />
        <div className="absolute -top-32 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-[110px] dark:bg-indigo-500/20" />
        <div className="absolute right-[-120px] top-44 h-[320px] w-[320px] rounded-full bg-cyan-500/10 blur-[100px] dark:bg-cyan-500/15" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 sm:gap-14 lg:grid-cols-12 lg:gap-10">
          {/* Left Copy Column */}
          <div className="flex min-w-0 flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="mb-6 inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-card/80 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-xs backdrop-blur-md"
            >
              <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
              <span className="truncate">Smart NFC &amp; QR Digital Identity Platform</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.06 }}
              className="font-display text-[2rem] font-bold leading-[1.12] tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]"
            >
              Your Business.{" "}
              <span className="gradient-text">One Smart Connection.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12 }}
              className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Connect your customers to everything your business offers with one
              simple NFC tap.
            </motion.p>

            {/* Primary & Secondary CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18 }}
              className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
            >
              <Button
                size="xl"
                asChild
                className="min-h-[48px] w-full shadow-lg shadow-primary/20 sm:w-auto"
              >
                <a href="#contact">
                  Get Your Smart Card
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
              <Button
                size="xl"
                variant="outline"
                asChild
                className="min-h-[48px] w-full bg-card/60 backdrop-blur-sm sm:w-auto"
              >
                <a href="#how-it-works">Explore How It Works</a>
              </Button>
            </motion.div>

            {/* Trust Badges */}
            <motion.ul
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.28 }}
              className="mt-10 grid w-full max-w-xl grid-cols-2 gap-x-4 gap-y-3 border-t border-border/70 pt-6 text-left sm:flex sm:flex-wrap sm:items-center sm:gap-x-6"
            >
              {TRUST_BADGES.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-2 text-xs font-medium text-muted-foreground sm:text-[13px]"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>{label}</span>
                </li>
              ))}
            </motion.ul>
          </div>

          {/* Right Animated Product Demo Column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.14 }}
            className="min-w-0 lg:col-span-6"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div className="relative mx-auto max-w-[540px] rounded-3xl border border-border/80 bg-card/60 p-3 shadow-2xl shadow-black/5 backdrop-blur-xl dark:shadow-black/40 sm:p-6">
              {/* Top Step Pills */}
              <div
                className="mb-4 grid grid-cols-3 items-center gap-1 rounded-2xl border border-border/70 bg-background/70 p-1 sm:mb-5 sm:gap-1.5 sm:p-1.5"
                role="tablist"
                aria-label="Product demonstration steps"
              >
                {STEPS.map((step) => {
                  const active = activeStep === step.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectStep(step.id)}
                      className={cn(
                        "relative flex min-h-[40px] cursor-pointer items-center justify-center rounded-xl px-1.5 py-2 text-[11px] font-medium transition-colors sm:px-3 sm:text-xs",
                        active
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="hero-step-pill"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-xl border border-border bg-card shadow-xs"
                        />
                      )}
                      <span className="relative z-10 truncate sm:hidden">
                        {step.id + 1}. {step.short}
                      </span>
                      <span className="relative z-10 hidden whitespace-nowrap sm:inline">
                        {step.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Animated Stage */}
              <div className="relative flex h-[300px] items-center justify-center overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-b from-muted/50 via-background to-muted/30 min-[400px]:h-[340px] sm:h-[420px]">
                {/* Scaled inner stage so NFC card + smartphone never clip or overlap on 360px */}
                <div className="relative flex h-[420px] w-[420px] shrink-0 origin-center scale-[0.68] items-center justify-center min-[400px]:scale-[0.78] sm:scale-100">
                  {/* Ambient radial glow */}
                <motion.div
                  className="pointer-events-none absolute h-64 w-64 rounded-full blur-3xl"
                  animate={{
                    backgroundColor:
                      activeStep === 0
                        ? "rgba(99, 102, 241, 0.24)"
                        : activeStep === 1
                          ? "rgba(34, 211, 238, 0.22)"
                          : "rgba(16, 185, 129, 0.22)",
                    scale: activeStep === 0 ? [1, 1.15, 1] : 1,
                  }}
                  transition={{ duration: 1.6, repeat: activeStep === 0 ? Infinity : 0 }}
                />

                {/* Smartphone Mockup */}
                <motion.div
                  className="relative z-10 w-[238px] rounded-[34px] border-[6px] border-zinc-900 bg-zinc-950 p-2 shadow-2xl ring-1 ring-white/10 dark:border-zinc-800 sm:w-[254px]"
                  animate={{
                    x: activeStep === 0 ? 44 : 0,
                    y: activeStep === 0 ? 12 : 0,
                    rotate: activeStep === 0 ? 4 : 0,
                    scale: activeStep === 0 ? 0.94 : 1,
                  }}
                  transition={{ type: "spring", stiffness: 200, damping: 24 }}
                >
                  {/* Dynamic Island */}
                  <div className="mx-auto mb-2 flex h-4 w-20 items-center justify-center rounded-full bg-black">
                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-800" />
                  </div>

                  {/* Screen */}
                  <div className="relative h-[318px] overflow-hidden rounded-[24px] bg-zinc-950 text-zinc-50 sm:h-[338px]">
                    <AnimatePresence mode="wait">
                      {activeStep === 0 && (
                        <motion.div
                          key="screen-step-0"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.25 }}
                          className="flex h-full flex-col items-center justify-between bg-gradient-to-b from-zinc-900 to-zinc-950 px-5 py-7 text-center"
                        >
                          <div className="space-y-1">
                            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-400">
                              Ready to scan
                            </p>
                            <p className="text-2xl font-semibold tracking-tight text-white">
                              09:41
                            </p>
                          </div>

                          {/* NFC ripple indicator */}
                          <div className="relative flex h-24 w-24 items-center justify-center">
                            {[0, 1, 2].map((ring) => (
                              <motion.span
                                key={ring}
                                className="absolute inset-0 rounded-full border border-indigo-400/50"
                                initial={{ scale: 0.55, opacity: 0.7 }}
                                animate={{ scale: 1.45, opacity: 0 }}
                                transition={{
                                  duration: 2,
                                  repeat: Infinity,
                                  delay: ring * 0.55,
                                  ease: "easeOut",
                                }}
                              />
                            ))}
                            <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/40">
                              <Wifi className="h-6 w-6 rotate-90" />
                            </div>
                          </div>

                          <div className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] text-zinc-300">
                            Hold near card to open page
                          </div>
                        </motion.div>
                      )}

                      {activeStep === 1 && (
                        <motion.div
                          key="screen-step-1"
                          initial={{ opacity: 0, y: 24 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -12 }}
                          transition={{ duration: 0.35, ease: "easeOut" }}
                          className="flex h-full flex-col bg-[#14100E] text-[#FAF5EE]"
                        >
                          {/* Mini NFC Banner Notification */}
                          <motion.div
                            initial={{ y: -28, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.08, type: "spring", stiffness: 260, damping: 24 }}
                            className="mx-2.5 mt-2 flex items-center gap-2 rounded-xl border border-white/15 bg-zinc-900/95 px-2.5 py-1.5 text-[10px] shadow-md"
                          >
                            <span className="flex h-4 w-4 items-center justify-center rounded-md bg-indigo-500 text-white">
                              <Nfc className="h-2.5 w-2.5" />
                            </span>
                            <span className="truncate font-medium text-white">
                              nextap.app/casa-darna
                            </span>
                            <CheckCircle2 className="ml-auto h-3 w-3 shrink-0 text-emerald-400" />
                          </motion.div>

                          {/* Mini Cover */}
                          <div className="relative mx-2.5 mt-2.5 h-20 overflow-hidden rounded-xl bg-gradient-to-br from-amber-700/70 via-stone-800 to-zinc-900">
                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(251,191,36,0.35),transparent_60%)]" />
                            <div className="absolute bottom-2 left-2.5 rounded-full bg-black/50 px-2 py-0.5 text-[9px] font-medium text-amber-200 backdrop-blur-sm">
                              Open Today
                            </div>
                          </div>

                          {/* Brand identity */}
                          <div className="-mt-5 flex flex-col items-center px-4 text-center">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#14100E] bg-amber-600 text-sm font-bold text-white shadow-md">
                              CD
                            </div>
                            <p className="mt-1.5 font-serif text-base font-semibold tracking-tight text-[#FAF5EE]">
                              Casa Darna
                            </p>
                            <p className="text-[10px] text-stone-300">
                              Mediterranean Bistro &amp; Espresso
                            </p>
                          </div>

                          {/* Skeleton/Preview buttons sliding in */}
                          <div className="mt-3.5 space-y-2 px-3">
                            {[
                              { label: "Reserve via WhatsApp", tint: "bg-amber-600 text-white" },
                              { label: "Leave a Google Review", tint: "bg-white/10 text-stone-100" },
                              { label: "Follow on Instagram", tint: "bg-white/10 text-stone-100" },
                            ].map((item, idx) => (
                              <motion.div
                                key={item.label}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.16 + idx * 0.08 }}
                                className={cn(
                                  "flex h-9 items-center justify-between rounded-xl px-3 text-[11px] font-medium",
                                  item.tint
                                )}
                              >
                                <span>{item.label}</span>
                                <ChevronRight className="h-3.5 w-3.5 opacity-70" />
                              </motion.div>
                            ))}
                          </div>
                        </motion.div>
                      )}

                      {activeStep === 2 && (
                        <motion.div
                          key="screen-step-2"
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.3 }}
                          className="flex h-full flex-col bg-zinc-950 px-3 py-4 text-zinc-50"
                        >
                          <div className="mb-3 flex items-center justify-between px-1">
                            <div>
                              <p className="text-xs font-semibold text-white">
                                Casa Darna
                              </p>
                              <p className="text-[10px] text-zinc-400">
                                Choose an action
                              </p>
                            </div>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-medium text-emerald-400">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                              Live
                            </span>
                          </div>

                          <div className="space-y-2">
                            {DEMO_ACTIONS.map((action, idx) => {
                              const Icon = action.icon;
                              return (
                                <motion.div
                                  key={action.label}
                                  initial={{ opacity: 0, x: -10 }}
                                  animate={{
                                    opacity: 1,
                                    x: 0,
                                    scale: idx === 0 ? [1, 1.03, 1] : 1,
                                    borderColor:
                                      idx === 0
                                        ? [
                                            "rgba(255,255,255,0.08)",
                                            "rgba(16,185,129,0.55)",
                                            "rgba(255,255,255,0.08)",
                                          ]
                                        : "rgba(255,255,255,0.08)",
                                  }}
                                  transition={{
                                    delay: idx * 0.08,
                                    duration: 0.35,
                                    scale:
                                      idx === 0
                                        ? {
                                            repeat: Infinity,
                                            repeatDelay: 1.6,
                                            duration: 0.9,
                                          }
                                        : undefined,
                                    borderColor:
                                      idx === 0
                                        ? {
                                            repeat: Infinity,
                                            repeatDelay: 1.6,
                                            duration: 0.9,
                                          }
                                        : undefined,
                                  }}
                                  className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-zinc-900/80 p-2.5"
                                >
                                  <span
                                    className={cn(
                                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                                      action.bg,
                                      action.accent
                                    )}
                                  >
                                    <Icon className="h-4 w-4" />
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-[11px] font-semibold text-white">
                                      {action.label}
                                    </p>
                                    <p className="truncate text-[9px] text-zinc-400">
                                      {action.sub}
                                    </p>
                                  </div>
                                  <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />
                                </motion.div>
                              );
                            })}
                          </div>

                          <div className="mt-auto flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] py-2 text-[10px] text-zinc-400">
                            <QrCode className="h-3 w-3 text-indigo-400" />
                            Save contact &amp; QR share built in
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>

                {/* Physical NFC Smart Card */}
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute z-20 w-[186px] rounded-2xl border border-white/15 bg-gradient-to-br from-zinc-900 via-zinc-950 to-indigo-950 p-4 text-white shadow-2xl shadow-indigo-950/50 sm:w-[206px]"
                  initial={false}
                  animate={
                    activeStep === 0
                      ? {
                          x: -68,
                          y: -26,
                          rotate: -12,
                          scale: 1,
                          opacity: 1,
                        }
                      : activeStep === 1
                        ? {
                            x: -165,
                            y: 78,
                            rotate: -18,
                            scale: 0.78,
                            opacity: 0.6,
                          }
                        : {
                            x: -175,
                            y: 112,
                            rotate: -20,
                            scale: 0.72,
                            opacity: 0.35,
                          }
                  }
                  transition={{ type: "spring", stiffness: 180, damping: 22 }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-white/10 text-[9px] font-bold">
                        NT
                      </span>
                      <span className="text-[11px] font-semibold tracking-tight text-zinc-100">
                        NexTap
                      </span>
                    </div>
                    <Wifi className="h-4 w-4 rotate-90 text-indigo-300" />
                  </div>
                  <div className="mt-7 flex items-end justify-between">
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.16em] text-zinc-400">
                        Smart Card
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-white">
                        Casa Darna
                      </p>
                    </div>
                    <div className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-white/10">
                      <QrCode className="h-4 w-4 text-zinc-200" />
                    </div>
                  </div>
                </motion.div>
                </div>
              </div>

              {/* Dynamic Step Caption + Progress Bar */}
              <div className="mt-4 flex flex-col gap-2">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={activeStep}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="min-h-[2.5rem] px-1 text-center text-xs leading-relaxed text-muted-foreground sm:text-[13px]"
                  >
                    {STEPS[activeStep].caption}
                  </motion.p>
                </AnimatePresence>

                <div className="grid grid-cols-3 gap-2">
                  {STEPS.map((step) => (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => handleSelectStep(step.id)}
                      aria-label={`Jump to step ${step.id + 1}: ${step.short}`}
                      className="flex min-h-[28px] w-full cursor-pointer items-center"
                    >
                      <span className="block h-1.5 w-full overflow-hidden rounded-full bg-border">
                        <motion.span
                          className="block h-full rounded-full bg-primary"
                          initial={{ width: "0%" }}
                          animate={{
                            width:
                              step.id < activeStep
                                ? "100%"
                                : step.id === activeStep
                                  ? "100%"
                                  : "0%",
                          }}
                          transition={{
                            duration:
                              step.id === activeStep && !isPaused ? 3.5 : 0.25,
                            ease: "linear",
                          }}
                        />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
