import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Sparkles } from "lucide-react";
import { BusinessPageView } from "@/components/business-page/business-page-view";
import { Badge } from "@/components/ui/badge";
import { DEMO_SLUGS, type DemoSlug } from "@/lib/constants";
import { getDemoBusinessBySlug } from "@/lib/demo-data";
import { getSiteUrl } from "@/lib/env";
import { cn } from "@/lib/utils";

const DEMO_LABELS: Record<DemoSlug, string> = {
  restaurant: "Restaurant",
  boutique: "Boutique",
  barbershop: "Barbershop",
  "beauty-salon": "Beauty Salon",
};

interface DemoPageProps {
  params: Promise<{ style: string }>;
}

export function generateStaticParams() {
  return DEMO_SLUGS.map((style) => ({ style }));
}

export async function generateMetadata({
  params,
}: DemoPageProps): Promise<Metadata> {
  const { style } = await params;
  const business = getDemoBusinessBySlug(style);

  if (!business) {
    return {
      title: "Demo Not Found",
    };
  }

  return {
    title: `${business.business_name} — ${DEMO_LABELS[business.slug as DemoSlug] ?? business.category} Live Demo`,
    description: `Interactive NexTap digital business page demo for ${business.category}. Sample data only.`,
  };
}

export default async function DemoStylePage({ params }: DemoPageProps) {
  const { style } = await params;
  const business = getDemoBusinessBySlug(style);

  if (!business) {
    notFound();
  }

  const activeSlug = business.slug.toLowerCase();

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-clip bg-background">
      {/* Floating Demo Switcher Bar */}
      <div className="sticky top-0 z-50 border-b border-border/80 bg-background/90 backdrop-blur-xl supports-[backdrop-filter]:bg-background/75">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-6 sm:py-2.5">
          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href="/#live-demo"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Back to Home</span>
              <span className="sm:hidden">Back</span>
            </Link>

            <Badge variant="warning" className="hidden gap-1 md:inline-flex">
              <Sparkles className="h-3 w-3" />
              Interactive Demo — Sample Data
            </Badge>
          </div>

          <nav
            aria-label="Demo style switcher"
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-lg border border-border/70 bg-muted/60 p-1 sm:flex-initial"
          >
            {DEMO_SLUGS.map((slug) => {
              const isActive = activeSlug === slug;
              return (
                <Link
                  key={slug}
                  href={`/demo/${slug}`}
                  className={cn(
                    "inline-flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    isActive
                      ? "bg-card text-foreground shadow-xs ring-1 ring-border/70"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {DEMO_LABELS[slug]}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center justify-center border-t border-border/50 bg-amber-500/10 py-1 text-[10px] font-medium text-amber-700 dark:text-amber-300 md:hidden">
          <Sparkles className="mr-1 h-3 w-3 shrink-0" />
          Interactive Demo — Sample Data
        </div>
      </div>

      {/* Real Business Page Component */}
      <BusinessPageView
        business={business}
        demoMode={true}
        siteUrl={getSiteUrl()}
      />
    </div>
  );
}
