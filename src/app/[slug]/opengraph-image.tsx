import { ImageResponse } from "next/og";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { RESERVED_SLUGS } from "@/lib/constants";
import { getSiteName, getSupabaseAnonKey, getSupabaseUrl } from "@/lib/env";
import { isLightColor, isValidHexColor } from "@/lib/utils";
import type { Database } from "@/types/database";

export const runtime = "nodejs";
export const alt = "Digital Business Card";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

interface OgImageProps {
  params: Promise<{ slug: string }>;
}

function getSafeColor(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  return isValidHexColor(value) ? value : fallback;
}

export default async function OpenGraphImage({ params }: OgImageProps) {
  const { slug: rawSlug } = await params;
  const slug = rawSlug.trim().toLowerCase();
  const siteName = getSiteName();

  let businessName = siteName;
  let category = "NFC & QR Digital Business Card";
  let description =
    "Tap or scan to connect instantly — reviews, social links, WhatsApp, and directions in one page.";
  let bgColor = "#0A0A0B";
  let primaryColor = "#6366F1";
  let textColor = "#FAFAFA";

  const supabaseUrl = getSupabaseUrl();
  const supabaseAnonKey = getSupabaseAnonKey();

  if (
    supabaseUrl &&
    supabaseAnonKey &&
    !(RESERVED_SLUGS as readonly string[]).includes(slug)
  ) {
    try {
      const supabase = createSupabaseJsClient<Database>(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data } = await supabase
        .from("businesses")
        .select(
          "business_name, category, description, background_color, primary_color, text_color"
        )
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();

      if (data) {
        businessName = data.business_name;
        category = data.category;
        description =
          data.description?.slice(0, 140) ||
          `Connect directly with ${data.business_name}.`;
        bgColor = getSafeColor(data.background_color, bgColor);
        primaryColor = getSafeColor(data.primary_color, primaryColor);
        textColor = getSafeColor(
          data.text_color,
          isLightColor(bgColor) ? "#0A0A0B" : "#FAFAFA"
        );
      }
    } catch {
      // Fall back gracefully to branded NexTap OG card.
    }
  }

  const initials = businessName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "NT";
  const primaryText = isLightColor(primaryColor) ? "#0A0A0B" : "#FFFFFF";
  const subtleBorder = isLightColor(bgColor)
    ? "rgba(0,0,0,0.12)"
    : "rgba(255,255,255,0.14)";
  const mutedText = isLightColor(bgColor)
    ? "rgba(10,10,11,0.68)"
    : "rgba(250,250,250,0.72)";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: bgColor,
          color: textColor,
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            position: "absolute",
            top: "-120px",
            right: "-100px",
            width: "520px",
            height: "520px",
            borderRadius: "9999px",
            backgroundColor: primaryColor,
            opacity: 0.22,
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <div
              style={{
                width: "76px",
                height: "76px",
                borderRadius: "20px",
                backgroundColor: primaryColor,
                color: primaryText,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "30px",
                fontWeight: 700,
              }}
            >
              {initials}
            </div>
            <div
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: "9999px",
                border: `1px solid ${subtleBorder}`,
                fontSize: "20px",
                fontWeight: 600,
                color: textColor,
                letterSpacing: "0.02em",
              }}
            >
              {category}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "22px",
              fontWeight: 600,
              color: mutedText,
            }}
          >
            {siteName}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "980px",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "68px",
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: "-0.03em",
              color: textColor,
            }}
          >
            {businessName}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "28px",
              lineHeight: 1.38,
              color: mutedText,
            }}
          >
            {description}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `1px solid ${subtleBorder}`,
            paddingTop: "24px",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "22px",
              color: primaryColor,
              fontWeight: 600,
            }}
          >
            /{slug}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "20px",
              color: mutedText,
            }}
          >
            Tap · Scan · Connect
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
