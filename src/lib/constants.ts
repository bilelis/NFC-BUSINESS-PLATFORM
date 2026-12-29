import type {
  ButtonStyle,
  FontFamily,
  LinkType,
  NfcStatus,
  TemplateType,
} from "@/types/database";

export const STORAGE_BUCKET = "business-assets" as const;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
] as const;

export const ALLOWED_IMAGE_EXTENSIONS = [
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".svg",
] as const;

export const BUSINESS_CATEGORIES = [
  "Restaurant & Café",
  "Clothing Boutique",
  "Barbershop",
  "Beauty Salon",
  "Hotel",
  "Retail Store",
  "Freelancer",
  "Local Services",
  "SME / PME",
  "Healthcare",
  "Fitness",
  "Real Estate",
] as const;

export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

export interface TemplateOption {
  value: TemplateType;
  label: string;
  description: string;
}

export const PAGE_TEMPLATES: readonly TemplateOption[] = [
  {
    value: "modern",
    label: "Modern",
    description: "Clean cards, crisp contrast, subtle glass depth.",
  },
  {
    value: "minimal",
    label: "Minimal",
    description: "Generous whitespace and typographic restraint.",
  },
  {
    value: "luxury",
    label: "Luxury",
    description: "Editorial serif accents with rich dark surfaces.",
  },
  {
    value: "restaurant",
    label: "Restaurant",
    description: "Warm hospitality framing for menus, maps, and bookings.",
  },
  {
    value: "retail",
    label: "Retail",
    description: "Visual-first boutique layout with bold shopping CTAs.",
  },
  {
    value: "professional",
    label: "Professional",
    description: "Executive polish for agencies, consultants, and clinics.",
  },
] as const;

export interface LinkTypeOption {
  value: LinkType;
  label: string;
  placeholder: string;
  defaultLabel: string;
  color: string;
}

export const LINK_TYPES: readonly LinkTypeOption[] = [
  {
    value: "whatsapp",
    label: "WhatsApp",
    placeholder: "https://wa.me/212600000000",
    defaultLabel: "Chat on WhatsApp",
    color: "#25D366",
  },
  {
    value: "google_reviews",
    label: "Google Reviews",
    placeholder: "https://g.page/r/your-business/review",
    defaultLabel: "Leave a Google Review",
    color: "#4285F4",
  },
  {
    value: "instagram",
    label: "Instagram",
    placeholder: "https://instagram.com/yourbusiness",
    defaultLabel: "Follow on Instagram",
    color: "#E4405F",
  },
  {
    value: "facebook",
    label: "Facebook",
    placeholder: "https://facebook.com/yourbusiness",
    defaultLabel: "Find us on Facebook",
    color: "#1877F2",
  },
  {
    value: "tiktok",
    label: "TikTok",
    placeholder: "https://tiktok.com/@yourbusiness",
    defaultLabel: "Watch on TikTok",
    color: "#000000",
  },
  {
    value: "website",
    label: "Website",
    placeholder: "https://yourbusiness.com",
    defaultLabel: "Visit Website",
    color: "#6366F1",
  },
  {
    value: "linkedin",
    label: "LinkedIn",
    placeholder: "https://linkedin.com/company/yourbusiness",
    defaultLabel: "Connect on LinkedIn",
    color: "#0A66C2",
  },
  {
    value: "youtube",
    label: "YouTube",
    placeholder: "https://youtube.com/@yourbusiness",
    defaultLabel: "Subscribe on YouTube",
    color: "#FF0000",
  },
  {
    value: "google_maps",
    label: "Google Maps",
    placeholder: "https://maps.google.com/?q=Your+Business",
    defaultLabel: "Get Directions",
    color: "#34A853",
  },
  {
    value: "custom",
    label: "Custom Link",
    placeholder: "https://example.com/menu",
    defaultLabel: "Explore More",
    color: "#8B5CF6",
  },
] as const;

export const LINK_TYPE_VALUES = LINK_TYPES.map((t) => t.value) as [
  LinkType,
  ...LinkType[],
];

export interface ButtonStyleOption {
  value: ButtonStyle;
  label: string;
  description: string;
}

export const BUTTON_STYLES: readonly ButtonStyleOption[] = [
  { value: "rounded", label: "Rounded", description: "Balanced 12px corners" },
  { value: "pill", label: "Pill", description: "Fully rounded capsule" },
  { value: "sharp", label: "Sharp", description: "Architectural crisp edges" },
  { value: "glass", label: "Glass", description: "Translucent frosted layer" },
  { value: "outline", label: "Outline", description: "Clean bordered button" },
] as const;

export interface FontOption {
  value: FontFamily;
  label: string;
  cssVariable: string;
  className: string;
}

export const FONT_OPTIONS: readonly FontOption[] = [
  {
    value: "inter",
    label: "Inter",
    cssVariable: "var(--font-inter)",
    className: "font-inter",
  },
  {
    value: "plus-jakarta",
    label: "Plus Jakarta Sans",
    cssVariable: "var(--font-plus-jakarta)",
    className: "font-plus-jakarta",
  },
  {
    value: "playfair",
    label: "Playfair Display",
    cssVariable: "var(--font-playfair)",
    className: "font-playfair",
  },
  {
    value: "space-grotesk",
    label: "Space Grotesk",
    cssVariable: "var(--font-space-grotesk)",
    className: "font-space-grotesk",
  },
] as const;

export const NFC_STATUSES: readonly {
  value: NfcStatus;
  label: string;
  description: string;
}[] = [
  {
    value: "ready",
    label: "Ready",
    description: "Card record created and awaiting NFC encoding.",
  },
  {
    value: "programmed",
    label: "Programmed",
    description: "URL written to the physical NFC chip via external writer.",
  },
  {
    value: "active",
    label: "Active",
    description: "Tested on iOS & Android and delivered to the client.",
  },
  {
    value: "disabled",
    label: "Disabled",
    description: "Card deactivated or awaiting replacement.",
  },
] as const;

export const RESERVED_SLUGS = [
  "admin",
  "api",
  "demo",
  "login",
  "logout",
  "auth",
  "robots.txt",
  "sitemap.xml",
  "favicon.ico",
  "_next",
  "static",
  "public",
] as const;

export const DEMO_SLUGS = [
  "restaurant",
  "boutique",
  "barbershop",
  "beauty-salon",
] as const;

export type DemoSlug = (typeof DEMO_SLUGS)[number];

export const DEFAULT_BRAND_COLORS = {
  background_color: "#0A0A0B",
  primary_color: "#6366F1",
  secondary_color: "#18181B",
  text_color: "#FAFAFA",
} as const;
