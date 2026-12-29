import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BusinessPageView } from "@/components/business-page/business-page-view";
import { BusinessUnavailable } from "@/components/business-page/business-unavailable";
import { RESERVED_SLUGS } from "@/lib/constants";
import { getSiteName, getSiteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Business, BusinessLink, BusinessWithRelations } from "@/types";

export const dynamic = "force-dynamic";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function normalizeSlug(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase();
  if (cleaned.length < 2 || cleaned.length > 64) return null;
  if (!SLUG_REGEX.test(cleaned)) return null;
  if ((RESERVED_SLUGS as readonly string[]).includes(cleaned)) return null;
  return cleaned;
}

type SlugLookupResult =
  | { status: "active"; business: BusinessWithRelations }
  | { status: "inactive"; slug: string }
  | { status: "not_found" };

async function loadBusinessBySlug(rawSlug: string): Promise<SlugLookupResult> {
  const slug = normalizeSlug(rawSlug);
  if (!slug) {
    return { status: "not_found" };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { status: "not_found" };
  }

  // Check narrow RPC first so deactivated businesses render BusinessUnavailable
  // without exposing private rows to anonymous callers.
  const { data: rpcStatus, error: rpcError } = await supabase.rpc(
    "get_business_slug_status",
    { p_slug: slug }
  );

  if (!rpcError && rpcStatus) {
    if (rpcStatus === "inactive") {
      return { status: "inactive", slug };
    }
    if (rpcStatus === "not_found") {
      return { status: "not_found" };
    }
  }

  const { data: businessRow, error: businessError } = await supabase
    .from("businesses")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (businessError || !businessRow) {
    return { status: "not_found" };
  }

  const business = businessRow as Business;
  if (!business.is_active) {
    return { status: "inactive", slug };
  }

  const { data: linkRows } = await supabase
    .from("business_links")
    .select("*")
    .eq("business_id", business.id)
    .eq("is_enabled", true)
    .order("display_order", { ascending: true });

  const businessWithRelations: BusinessWithRelations = {
    ...business,
    business_links: (linkRows ?? []) as BusinessLink[],
    // Never expose internal business_cards records to anonymous visitors.
    business_card: null,
  };

  return { status: "active", business: businessWithRelations };
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const siteName = getSiteName();
  const siteUrl = getSiteUrl();
  const result = await loadBusinessBySlug(slug);

  if (result.status !== "active") {
    return {
      title: result.status === "inactive" ? `Unavailable | ${siteName}` : `Not Found | ${siteName}`,
      robots: { index: false, follow: false },
    };
  }

  const { business } = result;
  const description =
    business.description?.trim() ||
    `Connect with ${business.business_name} (${business.category}) — view links, reviews, directions, and contact details.`;
  const canonicalUrl = `${siteUrl}/${encodeURIComponent(business.slug)}`;

  return {
    title: `${business.business_name} — ${business.category}`,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      url: canonicalUrl,
      title: `${business.business_name} | ${siteName}`,
      description,
      siteName,
    },
    twitter: {
      card: "summary_large_image",
      title: `${business.business_name} | ${siteName}`,
      description,
    },
  };
}

export default async function PublicBusinessPage({ params }: PageProps) {
  const { slug } = await params;
  const result = await loadBusinessBySlug(slug);

  if (result.status === "not_found") {
    notFound();
  }

  if (result.status === "inactive") {
    return <BusinessUnavailable slug={result.slug} />;
  }

  return (
    <BusinessPageView
      business={result.business}
      siteUrl={getSiteUrl()}
      demoMode={false}
    />
  );
}
