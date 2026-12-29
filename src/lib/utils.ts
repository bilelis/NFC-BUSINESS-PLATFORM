import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { getSiteUrl } from "./env";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function isValidHexColor(value: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(value.trim());
}

export function safeHref(rawUrl: string | null | undefined): string {
  if (!rawUrl) return "#";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "#";

  // Allow relative internal paths (not protocol-relative //)
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  // Allow safe mailto: and tel: links
  if (/^(mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return "#";
  } catch {
    return "#";
  }
}

export function formatUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("file:")
  ) {
    return "";
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith("//")) {
    return `https:${trimmed}`;
  }

  return `https://${trimmed}`;
}

export function getPublicBusinessUrl(
  slug: string,
  options?: { siteUrl?: string; source?: "qr" | "nfc" }
): string {
  const baseUrl = (options?.siteUrl ?? getSiteUrl()).replace(/\/+$/, "");
  const cleanSlug = encodeURIComponent(slug.trim().toLowerCase());
  const url = `${baseUrl}/${cleanSlug}`;
  if (options?.source) {
    return `${url}?src=${options.source}`;
  }
  return url;
}

export function formatDate(
  input: string | Date | null | undefined,
  options?: Intl.DateTimeFormatOptions
): string {
  if (!input) return "—";
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...options,
  }).format(date);
}

export function formatPhoneForWhatsApp(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

export function buildWhatsAppUrl(phone: string, message?: string): string {
  const digits = formatPhoneForWhatsApp(phone);
  if (!digits) return "";
  const base = `https://wa.me/${digits}`;
  if (message?.trim()) {
    return `${base}?text=${encodeURIComponent(message.trim())}`;
  }
  return base;
}

/**
 * Accepts either a raw phone number (e.g. "+212 6 12 34 56 78", "0033612345678")
 * or an existing WhatsApp URL (e.g. "https://wa.me/2126...") and returns a
 * safe, normalized https://wa.me/<digits> URL. Blocks unsafe schemes.
 */
export function normalizeWhatsAppUrl(input: string, message?: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("file:")
  ) {
    return "";
  }

  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\//i.test(trimmed)) {
    return trimmed.replace(/^http:\/\//i, "https://");
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  let digits = trimmed.replace(/[^\d]/g, "");
  if (digits.startsWith("00") && digits.length > 8) {
    digits = digits.slice(2);
  }
  if (digits.length >= 6) {
    const base = `https://wa.me/${digits}`;
    if (message?.trim()) {
      return `${base}?text=${encodeURIComponent(message.trim())}`;
    }
    return base;
  }

  return formatUrl(trimmed);
}

export function generateCardCode(slug?: string): string {
  const prefix = (slug ?? "NT")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 4)
    .padEnd(2, "X");
  const randomPart =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()
      : Math.random().toString(36).slice(2, 10).toUpperCase();
  return `NXT-${prefix}-${randomPart}`;
}

export function isLightColor(hex: string): boolean {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 3 && clean.length !== 6) return false;
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6;
}
