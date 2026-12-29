"use client";

import { motion } from "framer-motion";
import {
  Award,
  Globe,
  IdCard,
  LayoutTemplate,
  MessageCircle,
  Nfc,
  Palette,
  QrCode,
  Share2,
  Star,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface FeatureItem {
  icon: typeof Nfc;
  title: string;
  description: string;
  badge?: string;
  span?: string;
  note?: string;
}

const FEATURES: FeatureItem[] = [
  {
    icon: Nfc,
    title: "NFC Business Cards",
    description:
      "Programmed physical smart cards and counter stands that open your business page with a single phone tap — no app download needed.",
    span: "lg:col-span-2",
  },
  {
    icon: QrCode,
    title: "QR Code Access",
    description:
      "Every card includes a crisp, downloadable QR code fallback so older devices or camera-first visitors always connect smoothly.",
  },
  {
    icon: LayoutTemplate,
    title: "Personalized Landing Pages",
    description:
      "Mobile-first pages tailored for restaurants, boutiques, barbershops, beauty salons, and service brands.",
  },
  {
    icon: Star,
    title: "Google Reviews",
    description:
      "Send happy customers directly to your Google Review link in one tap to reduce friction and collect authentic feedback.",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp Integration",
    description:
      "Open direct WhatsApp conversations with optional pre-filled messages for bookings, menus, quotes, or quick support.",
  },
  {
    icon: Share2,
    title: "Social Media Integration",
    description:
      "Unify Instagram, TikTok, Facebook, LinkedIn, and YouTube in one polished destination you can reorder anytime.",
  },
  {
    icon: Globe,
    title: "Website Integration",
    description:
      "Feature your main site, online store, booking calendar, PDF menu, or Google Maps directions alongside your social channels.",
  },
  {
    icon: Palette,
    title: "Custom Branding",
    description:
      "Match your brand identity with custom logos, cover banners, fonts, button styles, and curated color palettes.",
  },
  {
    icon: IdCard,
    title: "Digital Business Identity",
    description:
      "One clean URL, one-tap Save Contact (vCard), instant QR sharing, and live updates whenever your phone or hours change.",
  },
  {
    icon: Award,
    title: "Optional Loyalty System",
    description:
      "Future-ready customer retention tools planned for businesses that want repeat-visit perks on top of their smart card.",
    badge: "Phase 2",
    note: "Loyalty stays completely separate from Google Reviews.",
    span: "lg:col-span-2",
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="scroll-mt-16 overflow-x-clip border-b border-border/60 py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Features
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Everything a modern local business needs in one tap
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            Built to replace paper business cards, scattered links, and awkward review requests with one refined experience.
          </p>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            const isPhase2 = Boolean(feature.badge);
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.4, delay: (index % 4) * 0.05 }}
                className={cn(
                  "group relative flex min-w-0 flex-col rounded-2xl border p-5 transition-all duration-300 hover:border-primary/35 hover:shadow-md sm:p-6",
                  isPhase2
                    ? "border-dashed border-primary/35 bg-primary/[0.03] dark:bg-primary/[0.06]"
                    : "border-border bg-card shadow-xs",
                  feature.span
                )}
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-xl border transition-colors",
                      isPhase2
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-border bg-background text-foreground group-hover:border-primary/30 group-hover:text-primary"
                    )}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  {feature.badge && (
                    <Badge variant="default" className="font-mono text-[11px]">
                      {feature.badge}
                    </Badge>
                  )}
                </div>

                <h3 className="font-display text-base font-semibold tracking-tight text-foreground">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>

                {feature.note && (
                  <p className="mt-4 border-t border-border/70 pt-3 text-xs font-medium text-foreground/80">
                    Policy note: {feature.note}
                  </p>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
