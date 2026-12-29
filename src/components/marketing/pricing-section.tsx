"use client";

import { motion } from "framer-motion";
import { ArrowRight, Check, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PricingPlan } from "@/types/database";
import { cn } from "@/lib/utils";

export interface PricingSectionProps {
  plans: PricingPlan[];
  isDefaultShell?: boolean;
}

function formatPlanPrice(plan: PricingPlan): {
  primary: string;
  period: string | null;
} {
  if (typeof plan.price === "number" && Number.isFinite(plan.price) && plan.price > 0) {
    const currency = plan.currency?.trim() || "";
    const formattedAmount = currency
      ? `${currency} ${plan.price}`
      : String(plan.price);
    return {
      primary: formattedAmount,
      period: plan.billing_period?.trim() || null,
    };
  }

  const label = plan.price_label?.trim();
  return {
    primary: label && label.length > 0 ? label : "Custom pricing — Request a quote",
    period: null,
  };
}

export function PricingSection({
  plans,
  isDefaultShell = false,
}: PricingSectionProps) {
  return (
    <section
      id="pricing"
      className="scroll-mt-16 overflow-x-clip border-b border-border/60 py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Pricing
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Plans built to grow with your business
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            Choose the package that fits your card volume, branding depth, and team needs. Every plan is managed in one clean portal.
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {plans.map((plan, index) => {
            const { primary, period } = formatPlanPrice(plan);
            const hasNumericPrice =
              typeof plan.price === "number" &&
              Number.isFinite(plan.price) &&
              plan.price > 0;
            const highlighted = Boolean(plan.highlighted);

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: index * 0.07 }}
                className={cn(
                  "relative flex min-w-0 flex-col rounded-2xl border p-5 transition-all duration-300 sm:p-7",
                  highlighted
                    ? "border-primary/50 bg-card shadow-xl shadow-primary/10 ring-1 ring-primary/25"
                    : "border-border bg-card shadow-xs hover:border-primary/30 hover:shadow-md"
                )}
              >
                {highlighted && (
                  <div className="mb-4">
                    <Badge variant="default" className="font-medium">
                      Most Popular
                    </Badge>
                  </div>
                )}

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
                      {plan.name}
                    </h3>
                    {plan.tagline && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {plan.tagline}
                      </p>
                    )}
                  </div>
                </div>

                {/* Price display — strictly no fake invented prices */}
                <div className="mt-6 border-y border-border/70 py-5">
                  <div className="flex items-baseline gap-2">
                    <span
                      className={cn(
                        "font-display font-bold tracking-tight text-foreground",
                        hasNumericPrice ? "text-3xl" : "text-lg"
                      )}
                    >
                      {primary}
                    </span>
                    {period && (
                      <span className="text-sm text-muted-foreground">
                        {period}
                      </span>
                    )}
                  </div>
                  {plan.description && (
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {plan.description}
                    </p>
                  )}
                </div>

                <ul className="mt-6 flex flex-1 flex-col gap-3">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-sm text-foreground/90"
                    >
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8">
                  <Button
                    asChild
                    size="lg"
                    variant={highlighted ? "default" : "outline"}
                    className="min-h-[44px] w-full"
                  >
                    <a href="#contact">
                      {plan.cta_label?.trim() || "Request a Quote"}
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </div>

        {isDefaultShell && (
          <div className="mx-auto mt-8 flex max-w-2xl items-center justify-center gap-2 rounded-xl border border-border/80 bg-muted/40 px-4 py-2.5 text-center text-xs text-muted-foreground">
            <Info className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span>
              Pricing tiers are currently showing default configurable shells. Final figures can be set anytime in Admin Settings.
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
