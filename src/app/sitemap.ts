import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { DEMO_SLUGS } from "@/lib/constants";
import { getSiteUrl, getSupabaseAnonKey, getSupabaseUrl } from "@/lib/env";
import type { Database } from "@/types/database";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...DEMO_SLUGS.map((slug) => ({
      url: `${siteUrl}/demo/${slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];

  const supabaseUrl = getSupabaseUrl();
  const supabaseAnonKey = getSupabaseAnonKey();

  if (!supabaseUrl || !supabaseAnonKey) {
    return staticEntries;
  }

  try {
    const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: businesses, error } = await supabase
      .from("businesses")
      .select("slug, updated_at")
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(1000);

    if (error || !businesses) {
      return staticEntries;
    }

    const businessEntries: MetadataRoute.Sitemap = businesses.map((biz) => ({
      url: `${siteUrl}/${encodeURIComponent(biz.slug)}`,
      lastModified: biz.updated_at ? new Date(biz.updated_at) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticEntries, ...businessEntries];
  } catch {
    return staticEntries;
  }
}
