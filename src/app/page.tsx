import { Navbar } from "@/components/marketing/navbar";
import { HeroSection } from "@/components/marketing/hero-section";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { FeaturesSection } from "@/components/marketing/features-section";
import { LiveDemoPreview } from "@/components/marketing/live-demo-preview";
import { PricingSection } from "@/components/marketing/pricing-section";
import { FaqSection } from "@/components/marketing/faq-section";
import { ContactSection } from "@/components/marketing/contact-section";
import { Footer } from "@/components/marketing/footer";
import { getSiteName, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { PricingPlan } from "@/types/database";

export const dynamic = "force-dynamic";

const DEFAULT_PRICING_PLANS: PricingPlan[] = [
  {
    id: "starter",
    name: "Starter",
    tagline: "For solo founders & small shops",
    price: null,
    price_label: "Custom pricing — Request a quote",
    description:
      "Everything needed to launch your first smart NFC card and digital business page.",
    features: [
      "Branded NFC smart card + QR code",
      "Custom mobile-first business page",
      "WhatsApp, Google Reviews & social links",
      "Instant link updates without reprinting",
      "One-tap Save Contact (vCard)",
    ],
    highlighted: false,
    cta_label: "Request a Quote",
  },
  {
    id: "business",
    name: "Business",
    tagline: "For growing storefronts & teams",
    price: null,
    price_label: "Custom pricing — Request a quote",
    description:
      "Designed for busy restaurants, salons, boutiques, and multi-staff locations.",
    features: [
      "Multiple smart cards or counter stands",
      "Industry templates & custom brand colors",
      "Logo, cover banner & typography controls",
      "High-resolution downloadable QR codes",
      "Tap, scan & link click analytics",
    ],
    highlighted: true,
    cta_label: "Request a Quote",
  },
  {
    id: "premium",
    name: "Premium",
    tagline: "For multi-location brands & agencies",
    price: null,
    price_label: "Custom pricing — Request a quote",
    description:
      "Tailored hardware rollout, white-glove page design, and custom domain options.",
    features: [
      "Custom-printed NFC hardware batch",
      "Dedicated design & onboarding setup",
      "Custom domain mapping option",
      "Priority support & card replacement",
      "Roadmap access to Phase 2 loyalty tools",
    ],
    highlighted: false,
    cta_label: "Request a Quote",
  },
];

interface LoadedSiteSettings {
  brandName: string;
  contactEmail: string | null;
  contactWhatsapp: string | null;
  pricingPlans: PricingPlan[];
  isDefaultShell: boolean;
}

async function loadSiteSettings(): Promise<LoadedSiteSettings> {
  const defaultBrand = getSiteName();
  const fallback: LoadedSiteSettings = {
    brandName: defaultBrand,
    contactEmail: null,
    contactWhatsapp: null,
    pricingPlans: DEFAULT_PRICING_PLANS,
    isDefaultShell: true,
  };

  if (!isSupabaseConfigured()) {
    return fallback;
  }

  try {
    const supabase = await createClient();
    if (!supabase) return fallback;

    const { data, error } = await supabase
      .from("site_settings")
      .select("brand_name, contact_email, contact_whatsapp, pricing_plans")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) {
      return fallback;
    }

    const dbPlans = Array.isArray(data.pricing_plans)
      ? (data.pricing_plans as PricingPlan[]).filter(
          (plan) => plan && typeof plan.name === "string" && Array.isArray(plan.features)
        )
      : [];

    const hasValidPlans = dbPlans.length > 0;
    const anyNumericPrice = dbPlans.some(
      (plan) => typeof plan.price === "number" && Number.isFinite(plan.price) && plan.price > 0
    );

    return {
      brandName: data.brand_name?.trim() || defaultBrand,
      contactEmail: data.contact_email?.trim() || null,
      contactWhatsapp: data.contact_whatsapp?.trim() || null,
      pricingPlans: hasValidPlans ? dbPlans : DEFAULT_PRICING_PLANS,
      isDefaultShell: !hasValidPlans || !anyNumericPrice,
    };
  } catch {
    return fallback;
  }
}

export default async function HomePage() {
  const settings = await loadSiteSettings();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar brandName={settings.brandName} />
      <main className="flex-1">
        <HeroSection />
        <HowItWorks />
        <FeaturesSection />
        <LiveDemoPreview />
        <PricingSection
          plans={settings.pricingPlans}
          isDefaultShell={settings.isDefaultShell}
        />
        <FaqSection />
        <ContactSection
          brandName={settings.brandName}
          contactEmail={settings.contactEmail}
          contactWhatsapp={settings.contactWhatsapp}
        />
      </main>
      <Footer brandName={settings.brandName} />
    </div>
  );
}
