"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Images,
  Mail,
  MapPin,
  Phone,
  QrCode,
  Share2,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";
import type {
  ButtonStyle,
  BusinessLink,
  EventType,
  FontFamily,
  GalleryImage,
  TemplateType,
} from "@/types/database";
import type { BusinessPageViewProps } from "@/types";
import {
  buildWhatsAppUrl,
  cn,
  getPublicBusinessUrl,
  isLightColor,
  isValidHexColor,
  normalizeWhatsAppUrl,
  safeHref,
} from "@/lib/utils";
import { getLinkTypeMeta, LinkIcon } from "./link-icon";
import { ShareQrModal } from "./share-qr-modal";

const FONT_CLASS_MAP: Record<FontFamily, string> = {
  inter: "font-inter",
  "plus-jakarta": "font-plus-jakarta",
  playfair: "font-playfair",
  "space-grotesk": "font-space-grotesk",
};

function normalizeHex(input: string | null | undefined, fallback: string): string {
  if (!input) return fallback;
  const trimmed = input.trim();
  return isValidHexColor(trimmed) ? trimmed : fallback;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.slice(0, 6);
  if (full.length !== 6) {
    return `rgba(99, 102, 241, ${alpha})`;
  }
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(99, 102, 241, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "NT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

function getButtonRadiusClass(style: ButtonStyle): string {
  switch (style) {
    case "pill":
      return "rounded-full";
    case "sharp":
      return "rounded-none";
    case "glass":
    case "outline":
    case "rounded":
    default:
      return "rounded-xl";
  }
}

function getButtonStyleProps(
  style: ButtonStyle,
  opts: {
    primary: string;
    secondary: string;
    text: string;
    isLightBg: boolean;
    featured?: boolean;
  }
): React.CSSProperties {
  const { primary, secondary, text, isLightBg, featured } = opts;
  const primaryContrast = isLightColor(primary) ? "#0A0A0B" : "#FFFFFF";

  if (featured) {
    return {
      backgroundColor: primary,
      color: primaryContrast,
      borderColor: hexToRgba(primary, 0.7),
      boxShadow: `0 12px 30px -12px ${hexToRgba(primary, 0.55)}`,
    };
  }

  switch (style) {
    case "outline":
      return {
        backgroundColor: "transparent",
        color: text,
        borderColor: hexToRgba(text, isLightBg ? 0.22 : 0.28),
      };
    case "glass":
      return {
        backgroundColor: hexToRgba(isLightBg ? "#FFFFFF" : "#FFFFFF", isLightBg ? 0.65 : 0.08),
        color: text,
        borderColor: hexToRgba(isLightBg ? "#000000" : "#FFFFFF", isLightBg ? 0.1 : 0.18),
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
      };
    case "pill":
    case "sharp":
    case "rounded":
    default:
      return {
        backgroundColor: hexToRgba(secondary, isLightBg ? 0.92 : 0.9),
        color: text,
        borderColor: hexToRgba(text, isLightBg ? 0.1 : 0.12),
      };
  }
}

function sendAnalyticsEvent(payload: {
  business_id: string;
  event_type: EventType;
  link_type?: string | null;
}) {
  const body = JSON.stringify(payload);
  try {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function"
    ) {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/events", blob)) {
        return;
      }
    }
    void fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    });
  } catch {
    // Non-blocking analytics — never interrupt user navigation.
  }
}

function escapeVCard(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function downloadVCard(params: {
  businessName: string;
  category: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  publicUrl: string;
  slug: string;
}) {
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${escapeVCard(params.businessName)}`,
    `ORG:${escapeVCard(params.businessName)}`,
    `TITLE:${escapeVCard(params.category)}`,
  ];
  if (params.phone) lines.push(`TEL;TYPE=WORK,VOICE:${params.phone}`);
  if (params.email) lines.push(`EMAIL;TYPE=WORK:${params.email}`);
  if (params.address || params.city || params.country) {
    const street = escapeVCard(params.address ?? "");
    const city = escapeVCard(params.city ?? "");
    const country = escapeVCard(params.country ?? "");
    lines.push(`ADR;TYPE=WORK:;;${street};${city};;;${country}`);
  }
  lines.push(`URL:${params.publicUrl}`);
  lines.push("END:VCARD");

  const blob = new Blob([lines.join("\r\n")], {
    type: "text/vcard;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${params.slug || "contact"}.vcf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

interface LinkButtonProps {
  link: BusinessLink;
  buttonStyle: ButtonStyle;
  primary: string;
  secondary: string;
  text: string;
  isLightBg: boolean;
  featured?: boolean;
  variant?: "default" | "minimal" | "luxury" | "tile" | "executive";
  animationsEnabled: boolean;
  onTrack: (linkType: string) => void;
}

function LinkButton({
  link,
  buttonStyle,
  primary,
  secondary,
  text,
  isLightBg,
  featured = false,
  variant = "default",
  animationsEnabled,
  onTrack,
}: LinkButtonProps) {
  const href =
    link.link_type === "whatsapp"
      ? safeHref(normalizeWhatsAppUrl(link.url))
      : safeHref(link.url);
  const isExternal = /^https?:\/\//i.test(href);
  const meta = getLinkTypeMeta(link.link_type);
  const radiusClass = getButtonRadiusClass(buttonStyle);
  const motionClass = animationsEnabled
    ? "transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]"
    : "transition-colors";
  const styleProps = getButtonStyleProps(buttonStyle, {
    primary,
    secondary,
    text,
    isLightBg,
    featured,
  });
  const iconColor = featured
    ? isLightColor(primary)
      ? "#0A0A0B"
      : "#FFFFFF"
    : meta.accentColor === "#000000" && !isLightBg
      ? text
      : meta.accentColor;

  if (variant === "tile") {
    return (
      <a
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        onClick={() => onTrack(link.link_type)}
        style={styleProps}
        className={cn(
          "group relative flex flex-col items-start justify-between gap-4 border p-4 text-left",
          radiusClass,
          motionClass
        )}
      >
        <div className="flex w-full items-center justify-between">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105"
            style={{
              backgroundColor: featured
                ? hexToRgba(isLightColor(primary) ? "#000000" : "#FFFFFF", 0.16)
                : hexToRgba(iconColor, isLightBg ? 0.12 : 0.16),
              color: iconColor,
            }}
          >
            <LinkIcon type={link.link_type} className="h-5 w-5" />
          </span>
          <ArrowUpRight className="h-4 w-4 opacity-50 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
        </div>
        <div className="w-full min-w-0">
          <p className="line-clamp-2 break-words text-sm font-semibold leading-snug">
            {link.label}
          </p>
          <p className="mt-0.5 truncate text-[11px] opacity-65">{meta.label}</p>
        </div>
      </a>
    );
  }

  if (variant === "minimal") {
    return (
      <a
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        onClick={() => onTrack(link.link_type)}
        style={{
          color: text,
          borderColor: hexToRgba(text, isLightBg ? 0.14 : 0.16),
        }}
        className={cn(
          "group flex w-full items-center justify-between border-b py-4 text-left",
          animationsEnabled && "transition-opacity duration-200 hover:opacity-75"
        )}
      >
        <span className="flex min-w-0 items-center gap-3.5">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center"
            style={{ color: featured ? primary : text }}
          >
            <LinkIcon type={link.link_type} className="h-4 w-4" strokeWidth={1.7} />
          </span>
          <span className="truncate text-[15px] font-medium tracking-tight">
            {link.label}
          </span>
        </span>
        <ArrowUpRight className="h-4 w-4 shrink-0 opacity-45 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-90" />
      </a>
    );
  }

  if (variant === "luxury") {
    return (
      <a
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        onClick={() => onTrack(link.link_type)}
        style={{
          ...styleProps,
          borderColor: featured
            ? hexToRgba(primary, 0.85)
            : hexToRgba(primary, 0.28),
        }}
        className={cn(
          "group relative flex w-full items-center gap-3.5 overflow-hidden border px-5 py-4 text-left",
          radiusClass,
          motionClass
        )}
      >
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border"
          style={{
            borderColor: featured
              ? hexToRgba(isLightColor(primary) ? "#000000" : "#FFFFFF", 0.25)
              : hexToRgba(primary, 0.35),
            color: featured ? (isLightColor(primary) ? "#0A0A0B" : "#FFFFFF") : primary,
            backgroundColor: featured
              ? "transparent"
              : hexToRgba(primary, 0.08),
          }}
        >
          <LinkIcon type={link.link_type} className="h-4 w-4" strokeWidth={1.6} />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium tracking-[0.04em]">
          {link.label}
        </span>
        <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
      </a>
    );
  }

  if (variant === "executive") {
    return (
      <a
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        onClick={() => onTrack(link.link_type)}
        style={styleProps}
        className={cn(
          "group flex w-full items-center gap-3.5 border px-4 py-3.5 text-left",
          radiusClass,
          motionClass
        )}
      >
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
          style={{
            backgroundColor: featured
              ? hexToRgba(isLightColor(primary) ? "#000000" : "#FFFFFF", 0.16)
              : hexToRgba(primary, isLightBg ? 0.1 : 0.15),
            color: featured ? (isLightColor(primary) ? "#0A0A0B" : "#FFFFFF") : primary,
          }}
        >
          <LinkIcon type={link.link_type} className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold leading-tight">
            {link.label}
          </span>
          <span className="block truncate text-[11px] opacity-60">
            {meta.label}
          </span>
        </span>
        <ArrowUpRight className="h-4 w-4 shrink-0 opacity-50 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
      </a>
    );
  }

  return (
    <a
      href={href}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
      onClick={() => onTrack(link.link_type)}
      style={styleProps}
      className={cn(
        "group relative flex w-full items-center gap-3.5 border px-4 py-3.5 text-left shadow-sm",
        radiusClass,
        motionClass
      )}
    >
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105"
        style={{
          backgroundColor: featured
            ? hexToRgba(isLightColor(primary) ? "#000000" : "#FFFFFF", 0.18)
            : hexToRgba(iconColor, isLightBg ? 0.12 : 0.16),
          color: iconColor,
        }}
      >
        <LinkIcon type={link.link_type} className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
        {link.label}
      </span>
      <ArrowUpRight className="h-4 w-4 shrink-0 opacity-55 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
    </a>
  );
}

interface QuickContactChipProps {
  href?: string;
  onClick?: () => void;
  label: string;
  icon: React.ReactNode;
  styleProps: React.CSSProperties;
  isExternal?: boolean;
}

function QuickContactChip({
  href,
  onClick,
  label,
  icon,
  styleProps,
  isExternal = false,
}: QuickContactChipProps) {
  const classes =
    "flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-[11px] font-medium transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer";

  if (href) {
    return (
      <a
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        onClick={onClick}
        style={styleProps}
        className={classes}
        aria-label={label}
      >
        {icon}
        <span className="truncate">{label}</span>
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      style={styleProps}
      className={classes}
      aria-label={label}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}

export function BusinessPageView({
  business,
  demoMode = false,
  siteUrl,
}: BusinessPageViewProps) {
  const [shareOpen, setShareOpen] = React.useState(false);
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);
  const [logoFailed, setLogoFailed] = React.useState(false);
  const [coverFailed, setCoverFailed] = React.useState(false);
  const [failedGalleryUrls, setFailedGalleryUrls] = React.useState<Set<string>>(
    () => new Set()
  );
  const touchStartRef = React.useRef<{ x: number; y: number } | null>(null);
  const trackedMountRef = React.useRef(false);

  React.useEffect(() => {
    setLogoFailed(false);
  }, [business.logo_url]);

  React.useEffect(() => {
    setCoverFailed(false);
  }, [business.cover_image_url]);

  React.useEffect(() => {
    setFailedGalleryUrls(new Set());
  }, [business.id, business.gallery_images]);

  const markGalleryImageFailed = React.useCallback((url: string) => {
    setFailedGalleryUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  }, []);

  const config = business.page_config ?? {};
  const template: TemplateType = business.template ?? "modern";
  const fontClass = FONT_CLASS_MAP[business.font_family ?? "inter"] ?? "font-inter";
  const buttonStyle: ButtonStyle = business.button_style ?? "rounded";

  const bgColor = normalizeHex(business.background_color, "#0A0A0B");
  const primaryColor = normalizeHex(business.primary_color, "#6366F1");
  const secondaryColor = normalizeHex(business.secondary_color, "#18181B");
  const textColor = normalizeHex(
    business.text_color,
    isLightColor(bgColor) ? "#0A0A0B" : "#FAFAFA"
  );
  const isLightBg = isLightColor(bgColor);

  const showLogo = config.show_logo !== false;
  const showCover =
    config.show_cover !== false && Boolean(business.cover_image_url) && !coverFailed;
  const showDescription = config.show_description !== false && Boolean(business.description);
  const showLocation =
    config.show_location !== false &&
    Boolean(business.address || business.city || business.country);
  const showContactBar = config.show_contact_bar !== false;
  const showSaveContact = config.show_save_contact !== false;
  const showQrShare = config.show_qr_share !== false;
  const showPoweredBy = config.show_powered_by !== false;
  const galleryImages = React.useMemo(
    () =>
      Array.isArray(business.gallery_images)
        ? (business.gallery_images as GalleryImage[]).filter(
            (img) => img && typeof img.url === "string" && img.url.trim().length > 0
          )
        : [],
    [business.gallery_images]
  );
  const showGallery = config.show_gallery !== false && galleryImages.length > 0;

  React.useEffect(() => {
    if (lightboxIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxIndex(null);
      else if (e.key === "ArrowRight")
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % galleryImages.length
        );
      else if (e.key === "ArrowLeft")
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + galleryImages.length) % galleryImages.length
        );
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, galleryImages.length]);

  const handleLightboxTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleLightboxTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || galleryImages.length <= 1) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % galleryImages.length
        );
      } else {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + galleryImages.length) % galleryImages.length
        );
      }
    }
  };

  const renderGallery = () => {
    if (!showGallery) return null;
    const itemRadius =
      buttonStyle === "sharp"
        ? "rounded-none"
        : buttonStyle === "pill"
          ? "rounded-2xl"
          : "rounded-xl";
    return (
      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Images
              className="h-4 w-4"
              style={{ color: primaryColor }}
            />
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] opacity-80">
              Gallery
            </h2>
          </div>
          <span
            className="rounded-full border px-2 py-0.5 text-[10px] font-medium opacity-75"
            style={{ borderColor: hexToRgba(textColor, isLightBg ? 0.14 : 0.18) }}
          >
            {galleryImages.length} {galleryImages.length === 1 ? "photo" : "photos"}
          </span>
        </div>

        <div
          className={cn(
            "grid gap-2.5",
            galleryImages.length === 1
              ? "grid-cols-1"
              : galleryImages.length === 2
                ? "grid-cols-2"
                : "grid-cols-2 sm:grid-cols-3"
          )}
        >
          {galleryImages.map((item, idx) => {
            const isFailed = failedGalleryUrls.has(item.url);
            return (
              <button
                key={`${item.url}-${idx}`}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                style={{
                  backgroundColor: hexToRgba(secondaryColor, 0.7),
                  borderColor: hexToRgba(textColor, isLightBg ? 0.1 : 0.14),
                }}
                className={cn(
                  "group relative aspect-square cursor-pointer overflow-hidden border text-left",
                  itemRadius,
                  animationsEnabled && "transition-transform duration-200 hover:-translate-y-0.5"
                )}
                aria-label={item.caption || `Open gallery photo ${idx + 1}`}
              >
                {isFailed ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 px-2 text-center opacity-60">
                    <Images className="h-6 w-6" />
                    <span className="text-[10px] font-medium">Photo unavailable</span>
                  </div>
                ) : (
                  <img
                    src={safeHref(item.url)}
                    alt={item.caption || `${business.business_name} photo ${idx + 1}`}
                    loading="lazy"
                    onError={() => markGalleryImageFailed(item.url)}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
                {item.caption && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-2.5 pb-2 pt-5">
                    <p className="truncate text-[11px] font-medium text-white">
                      {item.caption}
                    </p>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>
    );
  };
  const animationsEnabled =
    typeof config.animations_enabled === "boolean"
      ? config.animations_enabled
      : true;

  const coverOverlayOpacity =
    typeof config.cover_overlay_opacity === "number"
      ? Math.min(95, Math.max(0, config.cover_overlay_opacity)) / 100
      : 0.4;
  const bgOverlayOpacity =
    typeof config.background_overlay_opacity === "number"
      ? Math.min(95, Math.max(0, config.background_overlay_opacity)) / 100
      : 0.65;
  const bgPosition =
    typeof config.background_position === "string" && config.background_position.trim()
      ? config.background_position.trim()
      : "center";

  const displayHeading =
    typeof config.heading === "string" && config.heading.trim()
      ? config.heading.trim()
      : business.business_name;
  const displaySubtitle =
    typeof config.subtitle === "string" && config.subtitle.trim()
      ? config.subtitle.trim()
      : config.tagline?.trim() || business.category;
  const highlights = Array.isArray(config.highlights)
    ? config.highlights.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];

  const densityGap =
    config.layout_density === "compact"
      ? "gap-2.5"
      : config.layout_density === "spacious"
        ? "gap-4"
        : "gap-3";

  const enabledLinks = React.useMemo(
    () =>
      (business.business_links ?? [])
        .filter((l) => l.is_enabled)
        .sort((a, b) => a.display_order - b.display_order),
    [business.business_links]
  );

  const hasWhatsappLink = enabledLinks.some((l) => l.link_type === "whatsapp");
  const publicUrl = React.useMemo(() => {
    if (demoMode) {
      const base = (siteUrl ?? (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/+$/, "");
      return base ? `${base}/demo/${business.slug}` : `/demo/${business.slug}`;
    }
    return getPublicBusinessUrl(business.slug, { siteUrl });
  }, [business.slug, demoMode, siteUrl]);

  const locationString = [business.address, business.city, business.country]
    .filter(Boolean)
    .join(", ");

  // Track initial view / scan / tap once per session (skipped in demoMode)
  React.useEffect(() => {
    if (demoMode || trackedMountRef.current || !business.id) return;
    trackedMountRef.current = true;

    let eventType: EventType = "page_view";
    try {
      const params = new URLSearchParams(window.location.search);
      const src = params.get("src")?.toLowerCase();
      if (src === "qr") eventType = "qr_scan";
      else if (src === "nfc") eventType = "nfc_tap";
    } catch {
      eventType = "page_view";
    }

    const storageKey = `nextap_tracked_${business.id}_${eventType}`;
    try {
      if (window.sessionStorage.getItem(storageKey)) {
        return;
      }
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      // Proceed if sessionStorage is restricted (e.g., private browsing).
    }

    sendAnalyticsEvent({
      business_id: business.id,
      event_type: eventType,
      link_type: null,
    });
  }, [business.id, demoMode]);

  const handleTrackLinkClick = React.useCallback(
    (linkType: string) => {
      if (demoMode || !business.id) return;
      sendAnalyticsEvent({
        business_id: business.id,
        event_type: "link_click",
        link_type: linkType,
      });
    },
    [business.id, demoMode]
  );

  const handleSaveContact = () => {
    if (!demoMode && business.id) {
      sendAnalyticsEvent({
        business_id: business.id,
        event_type: "link_click",
        link_type: "vcard",
      });
    }
    downloadVCard({
      businessName: business.business_name,
      category: business.category,
      phone: business.phone,
      email: business.email,
      address: business.address,
      city: business.city,
      country: business.country,
      publicUrl,
      slug: business.slug,
    });
  };

  const chipStyle: React.CSSProperties = {
    backgroundColor: hexToRgba(secondaryColor, isLightBg ? 0.9 : 0.78),
    borderColor: hexToRgba(textColor, isLightBg ? 0.12 : 0.14),
    color: textColor,
  };

  const badgeStyle: React.CSSProperties = {
    backgroundColor: hexToRgba(primaryColor, isLightBg ? 0.1 : 0.18),
    borderColor: hexToRgba(primaryColor, 0.35),
    color: isLightBg && isLightColor(primaryColor) ? textColor : primaryColor,
  };

  const whatsappUrl = business.whatsapp
    ? buildWhatsAppUrl(business.whatsapp, `Hello ${business.business_name}!`)
    : "";

  const quickActions: React.ReactNode[] = [];
  if (showContactBar) {
    if (business.phone) {
      quickActions.push(
        <QuickContactChip
          key="phone"
          href={safeHref(`tel:${business.phone}`)}
          onClick={() => handleTrackLinkClick("phone")}
          label="Call"
          icon={<Phone className="h-4 w-4" />}
          styleProps={chipStyle}
        />
      );
    }
    if (business.email) {
      quickActions.push(
        <QuickContactChip
          key="email"
          href={safeHref(`mailto:${business.email}`)}
          onClick={() => handleTrackLinkClick("email")}
          label="Email"
          icon={<Mail className="h-4 w-4" />}
          styleProps={chipStyle}
        />
      );
    }
    if (whatsappUrl && !hasWhatsappLink) {
      quickActions.push(
        <QuickContactChip
          key="whatsapp"
          href={safeHref(whatsappUrl)}
          onClick={() => handleTrackLinkClick("whatsapp")}
          label="WhatsApp"
          icon={<LinkIcon type="whatsapp" className="h-4 w-4" />}
          styleProps={chipStyle}
          isExternal
        />
      );
    }
    if (showSaveContact && (business.phone || business.email || locationString)) {
      quickActions.push(
        <QuickContactChip
          key="save"
          onClick={handleSaveContact}
          label="Save"
          icon={<UserPlus className="h-4 w-4" />}
          styleProps={chipStyle}
        />
      );
    }
  }

  const quickActionsLayoutClass =
    quickActions.length >= 3
      ? "grid grid-cols-2 gap-2 sm:flex sm:items-stretch"
      : "flex flex-wrap items-stretch gap-2";

  const renderAvatar = (sizeClass: string, shapeClass = "rounded-2xl", ringColor?: string) => {
    if (!showLogo) return null;
    const content = business.logo_url && !logoFailed ? (
      <img
        src={safeHref(business.logo_url)}
        alt={`${business.business_name} logo`}
        onError={() => setLogoFailed(true)}
        className="h-full w-full object-cover"
      />
    ) : (
      <span
        className={cn(
          "flex h-full w-full items-center justify-center font-semibold tracking-tight",
          template === "luxury" ? "font-playfair text-2xl" : "text-xl"
        )}
        style={{
          background: `linear-gradient(135deg, ${primaryColor}, ${hexToRgba(primaryColor, 0.65)})`,
          color: isLightColor(primaryColor) ? "#0A0A0B" : "#FFFFFF",
        }}
      >
        {getInitials(business.business_name)}
      </span>
    );

    return (
      <div
        className={cn(
          "relative shrink-0 overflow-hidden shadow-xl",
          sizeClass,
          shapeClass
        )}
        style={{
          border: `2px solid ${ringColor ?? hexToRgba(bgColor, 0.9)}`,
          backgroundColor: secondaryColor,
        }}
      >
        {content}
      </div>
    );
  };

  const renderCustomCta = () => {
    if (!config.cta_label || !config.cta_url) return null;
    const href = safeHref(config.cta_url);
    const isExternal = /^https?:\/\//i.test(href);
    const radius = getButtonRadiusClass(buttonStyle);
    return (
      <a
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        onClick={() => handleTrackLinkClick("custom_cta")}
        style={getButtonStyleProps(buttonStyle, {
          primary: primaryColor,
          secondary: secondaryColor,
          text: textColor,
          isLightBg,
          featured: true,
        })}
        className={cn(
          "group flex w-full items-center justify-center gap-2 border px-5 py-3.5 text-sm font-semibold tracking-wide",
          radius,
          animationsEnabled && "transition-all duration-200 hover:-translate-y-0.5"
        )}
      >
        <span>{config.cta_label}</span>
        <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </a>
    );
  };

  const renderFooter = () => (
    <footer className="pb-safe mt-10 flex flex-col items-center gap-4 pb-8 text-center">
      {showLocation && (
        <div
          className="inline-flex max-w-full items-start justify-center gap-1.5 px-2 text-xs opacity-70"
          style={{ color: textColor }}
        >
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="break-words text-center">{locationString}</span>
        </div>
      )}
      {config.opening_hours && (
        <div
          className="inline-flex max-w-full items-start justify-center gap-1.5 px-2 text-[11px] opacity-60"
          style={{ color: textColor }}
        >
          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="break-words">{config.opening_hours}</span>
        </div>
      )}
      {showPoweredBy && (
        <Link
          href="/"
          className="mt-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium opacity-70 transition-opacity hover:opacity-100"
          style={{
            borderColor: hexToRgba(textColor, 0.14),
            color: textColor,
            backgroundColor: hexToRgba(secondaryColor, 0.45),
          }}
        >
          <Sparkles className="h-3 w-3" style={{ color: primaryColor }} />
          <span>Powered by NexTap</span>
        </Link>
      )}
    </footer>
  );

  const renderHighlights = () => {
    if (highlights.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center justify-center gap-2">
        {highlights.map((item) => (
          <span
            key={item}
            className="rounded-full border px-2.5 py-1 text-[11px] font-medium"
            style={{
              borderColor: hexToRgba(textColor, 0.14),
              backgroundColor: hexToRgba(secondaryColor, isLightBg ? 0.8 : 0.55),
              color: hexToRgba(textColor, 0.82),
            }}
          >
            {item}
          </span>
        ))}
      </div>
    );
  };

  const renderTopControls = (overCover = false) =>
    showQrShare ? (
      <div
        className={cn(
          "pointer-events-none inset-x-0 top-0 z-30 mx-auto flex max-w-[480px] items-center justify-between px-4 pt-4",
          demoMode ? "absolute" : "fixed"
        )}
      >
        <div className="pointer-events-auto">
          {demoMode && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md"
              style={{
                backgroundColor: overCover
                  ? "rgba(0,0,0,0.45)"
                  : hexToRgba(secondaryColor, 0.8),
                borderColor: overCover
                  ? "rgba(255,255,255,0.2)"
                  : hexToRgba(textColor, 0.14),
                color: overCover ? "#FFFFFF" : textColor,
              }}
            >
              Live Demo
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShareOpen(true)}
          aria-label="Share & QR code"
          className="pointer-events-auto inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-medium shadow-md backdrop-blur-md transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer"
          style={{
            backgroundColor: overCover
              ? "rgba(12,12,15,0.55)"
              : hexToRgba(secondaryColor, 0.85),
            borderColor: overCover
              ? "rgba(255,255,255,0.22)"
              : hexToRgba(textColor, 0.16),
            color: overCover ? "#FFFFFF" : textColor,
          }}
        >
          <QrCode className="h-4 w-4" />
          <Share2 className="h-3.5 w-3.5 opacity-80" />
        </button>
      </div>
    ) : null;

  const renderTemplateBody = () => {
    /* 1. MINIMAL TEMPLATE */
    if (template === "minimal") {
      return (
        <div className="mx-auto w-full max-w-[460px] px-4 pt-20 pb-8 sm:px-6">
          <div className="flex flex-col items-center text-center">
            {renderAvatar("h-20 w-20", "rounded-full", hexToRgba(textColor, 0.15))}
            <p
              className="mt-5 max-w-full break-words text-[11px] font-medium uppercase tracking-[0.2em] opacity-60"
              style={{ color: textColor }}
            >
              {displaySubtitle}
            </p>
            <h1 className="mt-2 max-w-full break-words text-3xl font-semibold tracking-tight">
              {displayHeading}
            </h1>
            {showDescription && (
              <p className="mt-3 max-w-sm break-words text-sm leading-relaxed opacity-75">
                {business.description}
              </p>
            )}
            {highlights.length > 0 && <div className="mt-4">{renderHighlights()}</div>}
          </div>

          {quickActions.length > 0 && (
            <div className={cn("mt-7", quickActionsLayoutClass)}>{quickActions}</div>
          )}

          {config.cta_label && config.cta_url && (
            <div className="mt-6">{renderCustomCta()}</div>
          )}

          <div
            className="mt-8 border-t"
            style={{ borderColor: hexToRgba(textColor, isLightBg ? 0.14 : 0.16) }}
          >
            {enabledLinks.map((link, index) => (
              <LinkButton
                key={link.id}
                link={link}
                buttonStyle={buttonStyle}
                primary={primaryColor}
                secondary={secondaryColor}
                text={textColor}
                isLightBg={isLightBg}
                featured={index === 0}
                variant="minimal"
                animationsEnabled={animationsEnabled}
                onTrack={handleTrackLinkClick}
              />
            ))}
          </div>

          {renderGallery()}
          {renderFooter()}
        </div>
      );
    }

    /* 2. LUXURY TEMPLATE */
    if (template === "luxury") {
      return (
        <div className="mx-auto w-full max-w-[460px] px-4 pt-16 pb-8">
          <div
            className="relative overflow-hidden rounded-[28px] border shadow-2xl"
            style={{
              backgroundColor: hexToRgba(secondaryColor, isLightBg ? 0.94 : 0.88),
              borderColor: hexToRgba(primaryColor, 0.35),
              boxShadow: `0 24px 60px -24px ${hexToRgba(primaryColor, 0.35)}`,
            }}
          >
            {showCover && (
              <div className="relative h-48 w-full overflow-hidden">
                <img
                  src={safeHref(business.cover_image_url)}
                  alt={`${business.business_name} cover`}
                  onError={() => setCoverFailed(true)}
                  className="h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(to bottom, rgba(0,0,0,${Math.max(0.15, coverOverlayOpacity * 0.5)}) 0%, ${secondaryColor} 100%)`,
                  }}
                />
              </div>
            )}

            <div className={cn("px-4 pb-8 sm:px-6", showCover ? "-mt-12 relative z-10" : "pt-10")}>
              <div className="flex flex-col items-center text-center">
                <div
                  className="rounded-full p-1"
                  style={{
                    border: `1px solid ${hexToRgba(primaryColor, 0.55)}`,
                    backgroundColor: secondaryColor,
                  }}
                >
                  {renderAvatar("h-20 w-20", "rounded-full", hexToRgba(primaryColor, 0.5))}
                </div>

                {config.badge_text && (
                  <span
                    className="mt-4 inline-flex max-w-full items-center break-words rounded-full border px-3 py-0.5 text-[10px] font-medium uppercase tracking-[0.22em]"
                    style={badgeStyle}
                  >
                    {config.badge_text}
                  </span>
                )}

                <h1 className="font-playfair mt-3 max-w-full break-words text-3xl font-semibold tracking-wide">
                  {displayHeading}
                </h1>
                <p
                  className="mt-1.5 max-w-full break-words text-[11px] font-medium uppercase tracking-[0.2em]"
                  style={{ color: primaryColor }}
                >
                  {displaySubtitle}
                </p>

                <div
                  className="my-4 h-px w-14"
                  style={{ backgroundColor: hexToRgba(primaryColor, 0.5) }}
                />

                {showDescription && (
                  <p className="max-w-sm break-words text-sm leading-relaxed opacity-80">
                    {business.description}
                  </p>
                )}
                {highlights.length > 0 && <div className="mt-4">{renderHighlights()}</div>}
              </div>

              {quickActions.length > 0 && (
                <div className={cn("mt-6", quickActionsLayoutClass)}>{quickActions}</div>
              )}

              {config.cta_label && config.cta_url && (
                <div className="mt-5">{renderCustomCta()}</div>
              )}

              <div className={cn("mt-6 flex flex-col", densityGap)}>
                {enabledLinks.map((link, index) => (
                  <LinkButton
                    key={link.id}
                    link={link}
                    buttonStyle={buttonStyle}
                    primary={primaryColor}
                    secondary={bgColor}
                    text={textColor}
                    isLightBg={isLightBg}
                    featured={index === 0}
                    variant="luxury"
                    animationsEnabled={animationsEnabled}
                    onTrack={handleTrackLinkClick}
                  />
                ))}
              </div>
            </div>
          </div>
          {renderGallery()}
          {renderFooter()}
        </div>
      );
    }

    /* 3. RESTAURANT TEMPLATE */
    if (template === "restaurant") {
      const topActions = enabledLinks.slice(0, 4);
      const remainingLinks = enabledLinks.slice(4);
      return (
        <div className="mx-auto w-full max-w-[480px] pb-8">
          <div className="relative h-64 w-full overflow-hidden">
            {showCover ? (
              <img
                src={safeHref(business.cover_image_url)}
                alt={`${business.business_name} dining banner`}
                onError={() => setCoverFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="h-full w-full"
                style={{
                  background: `linear-gradient(135deg, ${hexToRgba(primaryColor, 0.5)}, ${secondaryColor})`,
                }}
              />
            )}
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to bottom, rgba(0,0,0,${Math.max(0.2, coverOverlayOpacity * 0.6)}) 0%, rgba(0,0,0,${coverOverlayOpacity}) 50%, ${bgColor} 100%)`,
              }}
            />

            <div className="absolute inset-x-0 bottom-0 flex items-end gap-3.5 px-4 pb-4 sm:gap-4 sm:px-5">
              {renderAvatar("h-16 w-16", "rounded-2xl", hexToRgba(primaryColor, 0.6))}
              <div className="min-w-0 flex-1 pb-0.5">
                {config.badge_text && (
                  <span
                    className="mb-1.5 inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide backdrop-blur-md"
                    style={{
                      backgroundColor: hexToRgba(primaryColor, 0.22),
                      borderColor: hexToRgba(primaryColor, 0.45),
                      color: isLightBg ? textColor : "#FFFFFF",
                    }}
                  >
                    <Clock className="h-2.5 w-2.5 shrink-0" />
                    <span className="truncate">{config.badge_text}</span>
                  </span>
                )}
                <h1 className="line-clamp-2 break-words text-2xl font-bold leading-tight tracking-tight">
                  {displayHeading}
                </h1>
                <p className="break-words text-xs opacity-80">{displaySubtitle}</p>
              </div>
            </div>
          </div>

          <div className="px-4 pt-4 sm:px-5">
            {showDescription && (
              <p className="break-words text-sm leading-relaxed opacity-80">
                {business.description}
              </p>
            )}
            {highlights.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {highlights.map((item) => (
                  <span
                    key={item}
                    className="rounded-lg border px-2.5 py-1 text-[11px] font-medium"
                    style={{
                      borderColor: hexToRgba(primaryColor, 0.28),
                      backgroundColor: hexToRgba(primaryColor, 0.1),
                      color: textColor,
                    }}
                  >
                    {item}
                  </span>
                ))}
              </div>
            )}

            {quickActions.length > 0 && (
              <div className={cn("mt-5", quickActionsLayoutClass)}>{quickActions}</div>
            )}

            {config.cta_label && config.cta_url && (
              <div className="mt-5">{renderCustomCta()}</div>
            )}

            {topActions.length > 0 && (
              <div className="mt-6 grid grid-cols-2 gap-3">
                {topActions.map((link, index) => (
                  <LinkButton
                    key={link.id}
                    link={link}
                    buttonStyle={buttonStyle}
                    primary={primaryColor}
                    secondary={secondaryColor}
                    text={textColor}
                    isLightBg={isLightBg}
                    featured={index === 0}
                    variant="tile"
                    animationsEnabled={animationsEnabled}
                    onTrack={handleTrackLinkClick}
                  />
                ))}
              </div>
            )}

            {remainingLinks.length > 0 && (
              <div className={cn("mt-3 flex flex-col", densityGap)}>
                {remainingLinks.map((link) => (
                  <LinkButton
                    key={link.id}
                    link={link}
                    buttonStyle={buttonStyle}
                    primary={primaryColor}
                    secondary={secondaryColor}
                    text={textColor}
                    isLightBg={isLightBg}
                    animationsEnabled={animationsEnabled}
                    onTrack={handleTrackLinkClick}
                  />
                ))}
              </div>
            )}

            {renderGallery()}
            {renderFooter()}
          </div>
        </div>
      );
    }

    /* 4. RETAIL TEMPLATE */
    if (template === "retail") {
      const [featuredLink, ...channelLinks] = enabledLinks;
      return (
        <div className="mx-auto w-full max-w-[480px] pb-8">
          <div className="relative h-72 w-full overflow-hidden">
            {showCover ? (
              <img
                src={safeHref(business.cover_image_url)}
                alt={`${business.business_name} lookbook`}
                onError={() => setCoverFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="h-full w-full"
                style={{
                  background: `linear-gradient(145deg, ${secondaryColor}, ${hexToRgba(primaryColor, 0.3)})`,
                }}
              />
            )}
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to bottom, rgba(0,0,0,0.08) 0%, rgba(0,0,0,${coverOverlayOpacity}) 60%, ${bgColor} 100%)`,
              }}
            />
            {config.badge_text && (
              <span
                className="absolute left-4 top-16 inline-flex max-w-[calc(100%-2rem)] items-center truncate px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] sm:left-5"
                style={{
                  backgroundColor: primaryColor,
                  color: isLightColor(primaryColor) ? "#0A0A0B" : "#FFFFFF",
                }}
              >
                {config.badge_text}
              </span>
            )}
          </div>

          <div className="relative z-10 -mt-10 px-4 sm:px-5">
            <div className="flex items-end justify-between gap-3 sm:gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="break-words text-3xl font-bold leading-none tracking-tight">
                  {displayHeading}
                </h1>
                <p className="mt-1.5 break-words text-xs font-medium uppercase tracking-[0.14em] opacity-70">
                  {displaySubtitle}
                </p>
              </div>
              {renderAvatar("h-14 w-14", buttonStyle === "sharp" ? "rounded-none" : "rounded-xl")}
            </div>

            {showDescription && (
              <p className="mt-4 break-words text-sm leading-relaxed opacity-80">
                {business.description}
              </p>
            )}
            {highlights.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {highlights.map((item) => (
                  <span
                    key={item}
                    className="border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                    style={{
                      borderColor: hexToRgba(textColor, 0.2),
                      color: textColor,
                    }}
                  >
                    {item}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3">
              {config.cta_label && config.cta_url && renderCustomCta()}
              {featuredLink && (
                <LinkButton
                  link={featuredLink}
                  buttonStyle={buttonStyle}
                  primary={primaryColor}
                  secondary={secondaryColor}
                  text={textColor}
                  isLightBg={isLightBg}
                  featured
                  animationsEnabled={animationsEnabled}
                  onTrack={handleTrackLinkClick}
                />
              )}
            </div>

            {channelLinks.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                {channelLinks.map((link) => (
                  <LinkButton
                    key={link.id}
                    link={link}
                    buttonStyle={buttonStyle}
                    primary={primaryColor}
                    secondary={secondaryColor}
                    text={textColor}
                    isLightBg={isLightBg}
                    variant="tile"
                    animationsEnabled={animationsEnabled}
                    onTrack={handleTrackLinkClick}
                  />
                ))}
              </div>
            )}

            {quickActions.length > 0 && (
              <div className={cn("mt-5", quickActionsLayoutClass)}>{quickActions}</div>
            )}

            {renderGallery()}
            {renderFooter()}
          </div>
        </div>
      );
    }

    /* 5. PROFESSIONAL TEMPLATE */
    if (template === "professional") {
      return (
        <div className="mx-auto w-full max-w-[460px] px-4 pt-16 pb-8">
          <div
            className="overflow-hidden rounded-2xl border shadow-xl"
            style={{
              backgroundColor: secondaryColor,
              borderColor: hexToRgba(textColor, isLightBg ? 0.12 : 0.14),
            }}
          >
            <div className="h-2 w-full" style={{ backgroundColor: primaryColor }} />
            <div className="p-4 sm:p-6">
              <div className="flex items-center gap-3.5 sm:gap-4">
                {renderAvatar("h-16 w-16", "rounded-xl", hexToRgba(primaryColor, 0.35))}
                <div className="min-w-0 flex-1">
                  <h1 className="break-words text-xl font-bold tracking-tight">
                    {displayHeading}
                  </h1>
                  <p
                    className="mt-0.5 break-words text-sm font-medium"
                    style={{ color: primaryColor }}
                  >
                    {displaySubtitle}
                  </p>
                  {config.badge_text && (
                    <p className="mt-1 break-words text-xs opacity-65">
                      {config.badge_text}
                    </p>
                  )}
                </div>
              </div>

              {showDescription && (
                <p
                  className="mt-5 break-words border-t pt-4 text-sm leading-relaxed opacity-80"
                  style={{ borderColor: hexToRgba(textColor, 0.1) }}
                >
                  {business.description}
                </p>
              )}

              {quickActions.length > 0 && (
                <div className={cn("mt-5", quickActionsLayoutClass)}>{quickActions}</div>
              )}

              {highlights.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {highlights.map((item) => (
                    <span
                      key={item}
                      className="rounded-md px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: hexToRgba(primaryColor, 0.12),
                        color: textColor,
                      }}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {config.cta_label && config.cta_url && (
            <div className="mt-4">{renderCustomCta()}</div>
          )}

          {enabledLinks.length > 0 && (
            <section className="mt-6">
              <h2 className="mb-3 px-1 text-[11px] font-semibold uppercase tracking-[0.16em] opacity-55">
                Connect & Resources
              </h2>
              <div className={cn("flex flex-col", densityGap)}>
                {enabledLinks.map((link, index) => (
                  <LinkButton
                    key={link.id}
                    link={link}
                    buttonStyle={buttonStyle}
                    primary={primaryColor}
                    secondary={secondaryColor}
                    text={textColor}
                    isLightBg={isLightBg}
                    featured={index === 0}
                    variant="executive"
                    animationsEnabled={animationsEnabled}
                    onTrack={handleTrackLinkClick}
                  />
                ))}
              </div>
            </section>
          )}

          {renderGallery()}
          {renderFooter()}
        </div>
      );
    }

    /* 6. MODERN TEMPLATE (DEFAULT) */
    return (
      <div className="mx-auto w-full max-w-[460px] px-4 pt-16 pb-8">
        <div
          className="relative overflow-hidden rounded-[28px] border p-4 shadow-2xl sm:p-5"
          style={{
            backgroundColor: hexToRgba(secondaryColor, isLightBg ? 0.85 : 0.72),
            borderColor: hexToRgba(textColor, isLightBg ? 0.1 : 0.14),
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
          }}
        >
          {showCover && (
            <div className="relative mb-5 h-44 w-full overflow-hidden rounded-2xl">
              <img
                src={safeHref(business.cover_image_url)}
                alt={`${business.business_name} cover`}
                onError={() => setCoverFailed(true)}
                className="h-full w-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(to bottom, transparent 25%, rgba(0,0,0,${coverOverlayOpacity}) 100%)`,
                }}
              />
              {config.badge_text && (
                <span
                  className="absolute bottom-3 left-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full border border-white/25 bg-black/45 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md"
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: primaryColor }}
                  />
                  <span className="truncate">{config.badge_text}</span>
                </span>
              )}
            </div>
          )}

          <div
            className={cn(
              "flex flex-col items-center text-center",
              showCover && showLogo && "-mt-14 relative z-10"
            )}
          >
            {renderAvatar("h-20 w-20", "rounded-2xl", secondaryColor)}
            {!showCover && config.badge_text && (
              <span
                className="mt-4 inline-flex max-w-full items-center gap-1.5 break-words rounded-full border px-3 py-0.5 text-[11px] font-medium"
                style={badgeStyle}
              >
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: primaryColor }}
                />
                <span className="truncate">{config.badge_text}</span>
              </span>
            )}
            <h1 className="mt-3 max-w-full break-words text-2xl font-bold tracking-tight sm:text-[26px]">
              {displayHeading}
            </h1>
            <p className="mt-1 max-w-full break-words text-xs font-medium uppercase tracking-[0.14em] opacity-65">
              {displaySubtitle}
            </p>
            {showDescription && (
              <p className="mt-3 max-w-sm break-words text-sm leading-relaxed opacity-80">
                {business.description}
              </p>
            )}
            {highlights.length > 0 && <div className="mt-4">{renderHighlights()}</div>}
          </div>

          {quickActions.length > 0 && (
            <div className={cn("mt-6", quickActionsLayoutClass)}>{quickActions}</div>
          )}
        </div>

        {config.cta_label && config.cta_url && (
          <div className="mt-4">{renderCustomCta()}</div>
        )}

        <div className={cn("mt-4 flex flex-col", densityGap)}>
          {enabledLinks.map((link, index) => (
            <LinkButton
              key={link.id}
              link={link}
              buttonStyle={buttonStyle}
              primary={primaryColor}
              secondary={secondaryColor}
              text={textColor}
              isLightBg={isLightBg}
              featured={index === 0}
              animationsEnabled={animationsEnabled}
              onTrack={handleTrackLinkClick}
            />
          ))}
        </div>

        {renderGallery()}
        {renderFooter()}
      </div>
    );
  };

  return (
    <div
      className={cn(
        "relative min-h-[100dvh] w-full overflow-x-clip antialiased",
        fontClass
      )}
      style={{
        backgroundColor: bgColor,
        color: textColor,
      }}
    >
      {/* Optional full-page background image */}
      {business.background_image_url && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 bg-cover bg-no-repeat"
            style={{
              backgroundImage: `url("${safeHref(business.background_image_url)}")`,
              backgroundPosition: bgPosition,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0"
            style={{
              backgroundColor: hexToRgba(bgColor, bgOverlayOpacity),
            }}
          />
        </>
      )}

      {/* Ambient brand accent glow */}
      {config.accent_gradient !== false && template !== "minimal" && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
          <div
            className="absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full blur-[110px]"
            style={{
              backgroundColor: hexToRgba(primaryColor, isLightBg ? 0.14 : 0.28),
            }}
          />
          <div
            className="absolute bottom-0 right-0 h-64 w-64 rounded-full blur-[120px]"
            style={{
              backgroundColor: hexToRgba(primaryColor, isLightBg ? 0.08 : 0.16),
            }}
          />
        </div>
      )}

      {renderTopControls(showCover && (template === "restaurant" || template === "retail"))}

      <main className="relative z-10 w-full">{renderTemplateBody()}</main>

      <ShareQrModal
        open={shareOpen}
        onOpenChange={setShareOpen}
        businessName={business.business_name}
        slug={business.slug}
        publicUrl={publicUrl}
        demoMode={demoMode}
        accentColor={primaryColor}
      />

      {/* Fullscreen Photo Gallery Lightbox */}
      {lightboxIndex !== null && galleryImages[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo gallery viewer"
          className="pb-safe fixed inset-0 z-50 flex touch-pan-y items-center justify-center bg-black/92 p-4 backdrop-blur-sm"
          onClick={() => setLightboxIndex(null)}
          onTouchStart={handleLightboxTouchStart}
          onTouchEnd={handleLightboxTouchEnd}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(null);
            }}
            aria-label="Close gallery"
            className="absolute right-4 top-4 z-10 flex h-11 w-11 min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(
                    (lightboxIndex - 1 + galleryImages.length) %
                      galleryImages.length
                  );
                }}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 z-10 flex h-11 w-11 min-h-[44px] min-w-[44px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25 sm:left-4"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % galleryImages.length);
                }}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 z-10 flex h-11 w-11 min-h-[44px] min-w-[44px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25 sm:right-4"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div
            className="flex max-h-[88dvh] w-full max-w-4xl flex-col items-center gap-3 px-12 sm:px-14"
            onClick={(e) => e.stopPropagation()}
          >
            {failedGalleryUrls.has(galleryImages[lightboxIndex].url) ? (
              <div className="flex h-64 w-full max-w-md flex-col items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 text-white/70">
                <Images className="h-10 w-10 opacity-60" />
                <p className="text-sm font-medium">Photo unavailable</p>
              </div>
            ) : (
              <img
                src={safeHref(galleryImages[lightboxIndex].url)}
                alt={
                  galleryImages[lightboxIndex].caption ||
                  `${business.business_name} photo ${lightboxIndex + 1}`
                }
                onError={() =>
                  markGalleryImageFailed(galleryImages[lightboxIndex].url)
                }
                className="max-h-[74dvh] w-auto max-w-full rounded-xl object-contain shadow-2xl select-none"
                draggable={false}
              />
            )}
            <div className="flex max-w-full flex-col items-center gap-1 px-2 text-center text-white">
              {galleryImages[lightboxIndex].caption && (
                <p className="break-words text-sm font-medium">
                  {galleryImages[lightboxIndex].caption}
                </p>
              )}
              <p className="text-xs text-white/65">
                {lightboxIndex + 1} / {galleryImages.length}
                {galleryImages.length > 1 ? " · Swipe to browse" : ""}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BusinessPageView;
