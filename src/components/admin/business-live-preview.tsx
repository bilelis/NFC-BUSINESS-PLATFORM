"use client";

import { ExternalLink, MapPin, Share2 } from "lucide-react";
import { LinkIcon } from "@/components/business-page/link-icon";
import { cn, isLightColor } from "@/lib/utils";
import type {
  ButtonStyle,
  FontFamily,
  GalleryImage,
  LinkType,
  TemplateType,
} from "@/types/database";

export interface PreviewLink {
  link_type: LinkType;
  label: string;
  url: string;
  is_enabled: boolean;
}

export interface BusinessPreviewData {
  business_name: string;
  slug: string;
  category: string;
  description?: string | null;
  city?: string | null;
  country?: string | null;
  logo_url?: string | null;
  cover_image_url?: string | null;
  background_image_url?: string | null;
  background_color: string;
  primary_color: string;
  secondary_color: string;
  text_color: string;
  button_style: ButtonStyle;
  font_family: FontFamily;
  template: TemplateType;
  tagline?: string;
  badge_text?: string;
  background_position?: string;
  layout_density?: "compact" | "comfortable" | "spacious";
  show_logo?: boolean;
  show_cover?: boolean;
  show_description?: boolean;
  show_location?: boolean;
  show_gallery?: boolean;
  gallery_images?: GalleryImage[];
  links: PreviewLink[];
}

const FONT_CLASS_MAP: Record<FontFamily, string> = {
  inter: "font-inter",
  "plus-jakarta": "font-plus-jakarta",
  playfair: "font-playfair",
  "space-grotesk": "font-space-grotesk",
};

function renderLinkIcon(type: LinkType) {
  return <LinkIcon type={type} className="h-3.5 w-3.5 shrink-0" />;
}

export function BusinessLivePreview({ data }: { data: BusinessPreviewData }) {
  const fontClass = FONT_CLASS_MAP[data.font_family] ?? "font-inter";
  const enabledLinks = data.links.filter(
    (l) => l.is_enabled && l.url.trim().length > 0
  );
  const bgStyle: React.CSSProperties = {
    backgroundColor: data.background_color || "#0A0A0B",
    color: data.text_color || "#FAFAFA",
  };

  if (data.background_image_url) {
    const pos = data.background_position ?? "cover";
    bgStyle.backgroundImage = `linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0.72)), url("${data.background_image_url}")`;
    if (pos === "contain") {
      bgStyle.backgroundSize = "contain";
      bgStyle.backgroundRepeat = "no-repeat";
      bgStyle.backgroundPosition = "center";
    } else if (pos === "top") {
      bgStyle.backgroundSize = "cover";
      bgStyle.backgroundPosition = "top center";
    } else {
      bgStyle.backgroundSize = "cover";
      bgStyle.backgroundPosition = "center";
    }
  }

  const primaryIsLight = isLightColor(data.primary_color || "#6366F1");
  const radiusClass =
    data.button_style === "pill"
      ? "rounded-full"
      : data.button_style === "sharp"
        ? "rounded-none"
        : "rounded-xl";

  const gapClass =
    data.layout_density === "compact"
      ? "gap-1.5"
      : data.layout_density === "spacious"
        ? "gap-3"
        : "gap-2";

  const getButtonStyle = (index: number): React.CSSProperties => {
    const isPrimary = index === 0;
    switch (data.button_style) {
      case "outline":
        return {
          backgroundColor: "transparent",
          borderColor: isPrimary
            ? data.primary_color
            : `${data.text_color}33`,
          borderWidth: "1px",
          color: data.text_color,
        };
      case "glass":
        return {
          backgroundColor: isPrimary
            ? `${data.primary_color}CC`
            : `${data.text_color}14`,
          borderColor: `${data.text_color}24`,
          borderWidth: "1px",
          backdropFilter: "blur(8px)",
          color: isPrimary
            ? primaryIsLight
              ? "#09090b"
              : "#ffffff"
            : data.text_color,
        };
      default:
        return {
          backgroundColor: isPrimary ? data.primary_color : data.secondary_color,
          color: isPrimary
            ? primaryIsLight
              ? "#09090b"
              : "#ffffff"
            : data.text_color,
          borderColor: isPrimary ? "transparent" : `${data.text_color}18`,
          borderWidth: "1px",
        };
    }
  };

  const initials = (data.business_name || "NT")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Live Mobile Preview
        </span>
        <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium capitalize text-muted-foreground">
          {data.template}
        </span>
      </div>

      {/* Phone Frame */}
      <div className="mx-auto w-full max-w-[300px] rounded-[2.2rem] border-[6px] border-zinc-900 bg-zinc-950 p-1.5 shadow-2xl ring-1 ring-white/10">
        <div className="relative overflow-hidden rounded-[1.75rem]" style={bgStyle}>
          {/* Dynamic island notch */}
          <div className="pointer-events-none absolute left-1/2 top-2 z-20 h-4 w-20 -translate-x-1/2 rounded-full bg-black/80" />

          {/* Scrollable content area */}
          <div className={cn("min-h-[480px] max-h-[540px] overflow-y-auto pb-5", fontClass)}>
            {/* Cover image */}
            {data.show_cover !== false && data.cover_image_url ? (
              <div className="relative h-28 w-full overflow-hidden">
                <img
                  src={data.cover_image_url}
                  alt="Cover preview"
                  className="h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(to bottom, transparent 20%, ${data.background_color} 100%)`,
                  }}
                />
              </div>
            ) : (
              <div
                className="h-14 w-full"
                style={{
                  background: `linear-gradient(135deg, ${data.primary_color}40, transparent)`,
                }}
              />
            )}

            <div className="relative -mt-8 px-4 text-center">
              {/* Logo / Avatar */}
              {data.show_logo !== false && (
                <div
                  className={cn(
                    "mx-auto mb-2.5 flex h-16 w-16 items-center justify-center overflow-hidden border-2 shadow-lg",
                    data.template === "luxury" ? "rounded-lg" : "rounded-2xl"
                  )}
                  style={{
                    backgroundColor: data.secondary_color,
                    borderColor: data.background_color,
                  }}
                >
                  {data.logo_url ? (
                    <img
                      src={data.logo_url}
                      alt="Logo preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span
                      className="text-base font-bold"
                      style={{ color: data.primary_color }}
                    >
                      {initials || "NT"}
                    </span>
                  )}
                </div>
              )}

              {/* Badge */}
              {data.badge_text && (
                <span
                  className="mb-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium"
                  style={{
                    backgroundColor: `${data.primary_color}28`,
                    color: data.text_color,
                    border: `1px solid ${data.primary_color}55`,
                  }}
                >
                  {data.badge_text}
                </span>
              )}

              {/* Name */}
              <h3
                className={cn(
                  "text-base font-bold leading-tight",
                  data.template === "luxury" && "tracking-wide"
                )}
              >
                {data.business_name || "Your Business Name"}
              </h3>

              {/* Category / Tagline */}
              <p className="mt-0.5 text-[11px] opacity-75">
                {data.tagline || data.category || "Category"}
              </p>

              {/* Location */}
              {data.show_location !== false && (data.city || data.country) && (
                <p className="mt-1 inline-flex items-center gap-1 text-[10px] opacity-65">
                  <MapPin className="h-2.5 w-2.5" />
                  {[data.city, data.country].filter(Boolean).join(", ")}
                </p>
              )}

              {/* Description */}
              {data.show_description !== false && data.description && (
                <p className="mt-2 line-clamp-3 text-[11px] leading-relaxed opacity-80">
                  {data.description}
                </p>
              )}

              {/* Links */}
              <div className={cn("mt-4 flex flex-col", gapClass)}>
                {enabledLinks.length > 0 ? (
                  enabledLinks.slice(0, 6).map((link, idx) => (
                    <div
                      key={`${link.link_type}-${idx}`}
                      className={cn(
                        "flex items-center justify-between px-3 py-2.5 text-left text-xs font-medium shadow-sm transition-transform",
                        radiusClass
                      )}
                      style={getButtonStyle(idx)}
                    >
                      <span className="flex items-center gap-2 truncate">
                        {renderLinkIcon(link.link_type)}
                        <span className="truncate">{link.label || link.link_type}</span>
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                    </div>
                  ))
                ) : (
                  <div
                    className="rounded-xl border border-dashed px-3 py-5 text-[11px] opacity-60"
                    style={{ borderColor: `${data.text_color}30` }}
                  >
                    Add links in the Social Links tab to preview action buttons.
                  </div>
                )}
              </div>

              {/* Mini Gallery Preview */}
              {data.show_gallery !== false &&
                data.gallery_images &&
                data.gallery_images.length > 0 && (
                  <div className="mt-4 text-left">
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider opacity-60">
                      Gallery ({data.gallery_images.length})
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {data.gallery_images.slice(0, 6).map((img, i) => (
                        <div
                          key={`${img.url}-${i}`}
                          className="aspect-square overflow-hidden rounded-md bg-black/20"
                        >
                          <img
                            src={img.url}
                            alt={img.caption || `Gallery ${i + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Footer share preview */}
              <div className="mt-5 flex items-center justify-center gap-1.5 text-[10px] opacity-55">
                <Share2 className="h-2.5 w-2.5" />
                <span>/{data.slug || "your-slug"}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
