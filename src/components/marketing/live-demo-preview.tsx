"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronRight,
  ExternalLink,
  Globe,
  MapPin,
  MessageCircle,
  Scissors,
  ShoppingBag,
  Sparkles,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DEMO_BUSINESSES } from "@/lib/demo-data";
import type { DemoSlug } from "@/lib/constants";
import type { ButtonStyle, FontFamily, LinkType } from "@/types/database";
import { cn, isLightColor } from "@/lib/utils";

const VERTICALS: Array<{
  slug: DemoSlug;
  label: string;
  subtitle: string;
  icon: typeof UtensilsCrossed;
}> = [
  {
    slug: "restaurant",
    label: "Restaurant",
    subtitle: "Menus, reservations & reviews",
    icon: UtensilsCrossed,
  },
  {
    slug: "boutique",
    label: "Clothing Boutique",
    subtitle: "Lookbooks, drops & styling",
    icon: ShoppingBag,
  },
  {
    slug: "barbershop",
    label: "Barbershop",
    subtitle: "Chair bookings & walk-ins",
    icon: Scissors,
  },
  {
    slug: "beauty-salon",
    label: "Beauty Salon",
    subtitle: "Treatments & WhatsApp booking",
    icon: Sparkles,
  },
];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function getFontClass(font: FontFamily): string {
  switch (font) {
    case "playfair":
      return "font-playfair";
    case "plus-jakarta":
      return "font-plus-jakarta";
    case "space-grotesk":
      return "font-space-grotesk";
    default:
      return "font-inter";
  }
}

function getButtonRadius(style: ButtonStyle): string {
  switch (style) {
    case "pill":
      return "rounded-full";
    case "sharp":
      return "rounded-none";
    default:
      return "rounded-xl";
  }
}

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

function getLinkIcon(type: LinkType) {
  switch (type) {
    case "whatsapp":
      return MessageCircle;
    case "google_reviews":
      return Star;
    case "instagram":
      return InstagramIcon;
    case "google_maps":
      return MapPin;
    case "website":
      return Globe;
    default:
      return ExternalLink;
  }
}

export function LiveDemoPreview() {
  const [selected, setSelected] = React.useState<DemoSlug>("restaurant");
  const [coverFailed, setCoverFailed] = React.useState(false);
  const business = DEMO_BUSINESSES[selected];

  React.useEffect(() => {
    setCoverFailed(false);
  }, [selected, business.cover_image_url]);
  const isLightBg = isLightColor(business.background_color);
  const isLightPrimary = isLightColor(business.primary_color);
  const fontClass = getFontClass(business.font_family);
  const radiusClass = getButtonRadius(business.button_style);
  const visibleLinks = business.business_links
    .filter((l) => l.is_enabled)
    .sort((a, b) => a.display_order - b.display_order)
    .slice(0, 4);

  return (
    <section
      id="live-demo"
      className="scroll-mt-16 overflow-x-clip border-b border-border/60 py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Live Demo Preview
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            See how NexTap adapts to every industry
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            Switch between four sample businesses below, or open any full interactive demo page.
          </p>
        </div>

        <div className="mt-10 grid items-center gap-8 sm:mt-14 sm:gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Vertical Switcher */}
          <div className="flex min-w-0 flex-col gap-3 lg:col-span-5">
            <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-3 lg:overflow-visible lg:pb-0">
              {VERTICALS.map((item) => {
                const Icon = item.icon;
                const active = selected === item.slug;
                const demoBiz = DEMO_BUSINESSES[item.slug];
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => setSelected(item.slug)}
                    className={cn(
                      "group relative flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-200 lg:w-full lg:gap-4 lg:rounded-2xl lg:p-4",
                      active
                        ? "border-primary/50 bg-card shadow-md ring-1 ring-primary/20"
                        : "border-border bg-card/50 hover:border-border hover:bg-card"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors lg:h-11 lg:w-11 lg:rounded-xl",
                        active
                          ? "border-primary/30 bg-primary/10 text-primary"
                          : "border-border bg-background text-muted-foreground group-hover:text-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4 lg:h-5 lg:w-5" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="whitespace-nowrap font-display text-sm font-semibold text-foreground lg:text-base">
                          {item.label}
                        </span>
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/10 dark:border-white/20"
                          style={{ backgroundColor: demoBiz.primary_color }}
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-0.5 hidden text-xs text-muted-foreground lg:block lg:text-sm">
                        {demoBiz.business_name} · {item.subtitle}
                      </p>
                    </div>

                    <ChevronRight
                      className={cn(
                        "hidden h-4 w-4 shrink-0 transition-transform lg:block",
                        active
                          ? "translate-x-0.5 text-primary"
                          : "text-muted-foreground/60"
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <div className="mt-1 flex flex-col items-stretch gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center lg:mt-4 lg:pt-2">
              <Button size="lg" asChild className="min-h-[44px] w-full shadow-sm shadow-primary/20 sm:w-auto">
                <Link href={`/demo/${business.slug}`}>
                  Open Full Live Demo
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </Button>
              <Badge variant="secondary" className="w-fit self-center py-1 text-xs sm:self-auto">
                Interactive Demo · Sample Data
              </Badge>
            </div>
          </div>

          {/* Right Live Smartphone Preview */}
          <div className="flex min-w-0 flex-col items-center lg:col-span-7">
            <div className="relative flex w-full max-w-[460px] flex-col items-center justify-center rounded-3xl border border-border/80 bg-card/50 p-4 sm:p-8">
              <div
                className="pointer-events-none absolute inset-0 rounded-3xl opacity-20 blur-2xl transition-colors duration-500"
                style={{
                  background: `radial-gradient(circle at 50% 45%, ${business.primary_color}, transparent 68%)`,
                }}
                aria-hidden="true"
              />

              {/* Phone Shell */}
              <div className="relative z-10 w-full max-w-[280px] rounded-[38px] border-[7px] border-zinc-900 bg-zinc-950 p-2 shadow-2xl ring-1 ring-white/10 dark:border-zinc-800 sm:max-w-[300px]">
                <div className="mx-auto mb-2 h-4 w-20 rounded-full bg-black" />

                <div className="relative h-[460px] overflow-hidden rounded-[26px] sm:h-[470px]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={business.slug}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.28 }}
                      className="flex h-full flex-col overflow-hidden"
                      style={{
                        backgroundColor: business.background_color,
                        color: business.text_color,
                      }}
                    >
                      {/* Cover */}
                      <div className="relative h-28 w-full shrink-0 overflow-hidden">
                        {business.cover_image_url && !coverFailed ? (
                          <img
                            src={business.cover_image_url}
                            alt={`${business.business_name} cover`}
                            onError={() => setCoverFailed(true)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div
                            className="h-full w-full"
                            style={{ backgroundColor: business.primary_color }}
                          />
                        )}
                        <div
                          className="absolute inset-0"
                          style={{
                            background: `linear-gradient(to top, ${business.background_color} 0%, rgba(0,0,0,0.22) 100%)`,
                          }}
                        />
                        {business.page_config?.badge_text && (
                          <span
                            className="absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[9px] font-medium backdrop-blur-md"
                            style={{
                              backgroundColor: isLightBg
                                ? "rgba(255,255,255,0.82)"
                                : "rgba(0,0,0,0.55)",
                              color: business.text_color,
                            }}
                          >
                            {business.page_config.badge_text}
                          </span>
                        )}
                      </div>

                      {/* Identity */}
                      <div className="-mt-7 flex flex-col items-center px-4 text-center">
                        <div
                          className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border-4 text-base font-bold shadow-lg"
                          style={{
                            backgroundColor: business.primary_color,
                            borderColor: business.background_color,
                            color: isLightPrimary ? "#09090B" : "#FFFFFF",
                          }}
                        >
                          {getInitials(business.business_name)}
                        </div>
                        <h3
                          className={cn(
                            "mt-2 text-lg font-bold tracking-tight",
                            fontClass
                          )}
                        >
                          {business.business_name}
                        </h3>
                        <p className="mt-0.5 text-[11px] opacity-75">
                          {business.page_config?.tagline ?? business.category}
                        </p>
                        {business.city && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[10px] opacity-60">
                            <MapPin className="h-2.5 w-2.5" />
                            {business.city}, {business.country}
                          </p>
                        )}
                      </div>

                      {/* Highlights */}
                      {business.page_config?.highlights && (
                        <div className="mt-3 flex flex-wrap justify-center gap-1.5 px-4">
                          {business.page_config.highlights
                            .slice(0, 3)
                            .map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full px-2 py-0.5 text-[9px] font-medium"
                                style={{
                                  backgroundColor: business.secondary_color,
                                  color: business.text_color,
                                }}
                              >
                                {tag}
                              </span>
                            ))}
                        </div>
                      )}

                      {/* Links */}
                      <div className="mt-4 flex flex-col gap-2 px-4">
                        {visibleLinks.map((link, idx) => {
                          const Icon = getLinkIcon(link.link_type);
                          const isPrimaryBtn = idx === 0;
                          const isGlass = business.button_style === "glass";
                          const isOutline = business.button_style === "outline";
                          return (
                            <div
                              key={link.id}
                              className={cn(
                                "flex h-10 items-center gap-2.5 px-3 text-[11px] font-medium transition-transform",
                                radiusClass,
                                isGlass && "backdrop-blur-md"
                              )}
                              style={{
                                backgroundColor: isPrimaryBtn
                                  ? business.primary_color
                                  : isOutline
                                    ? "transparent"
                                    : isGlass
                                      ? isLightBg
                                        ? "rgba(0,0,0,0.06)"
                                        : "rgba(255,255,255,0.09)"
                                      : business.secondary_color,
                                color: isPrimaryBtn
                                  ? isLightPrimary
                                    ? "#09090B"
                                    : "#FFFFFF"
                                  : business.text_color,
                                border:
                                  isOutline || isGlass
                                    ? `1px solid ${
                                        isLightBg
                                          ? "rgba(0,0,0,0.12)"
                                          : "rgba(255,255,255,0.14)"
                                      }`
                                    : "1px solid transparent",
                              }}
                            >
                              <Icon className="h-3.5 w-3.5 shrink-0 opacity-85" />
                              <span className="flex-1 truncate">
                                {link.label}
                              </span>
                              <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                            </div>
                          );
                        })}
                      </div>

                      {/* Mini footer */}
                      <div className="mt-auto px-4 pb-3 pt-2 text-center text-[9px] opacity-50">
                        Powered by NexTap · /{business.slug}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <div className="relative z-10 mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-md border border-border bg-background/80 px-2 py-0.5 font-mono text-[11px]">
                  Template: {business.template}
                </span>
                <span className="rounded-md border border-border bg-background/80 px-2 py-0.5 font-mono text-[11px]">
                  Buttons: {business.button_style}
                </span>
                <span className="rounded-md border border-border bg-background/80 px-2 py-0.5 font-mono text-[11px]">
                  Font: {business.font_family}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
