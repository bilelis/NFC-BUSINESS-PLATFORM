import { z } from "zod";
import {
  ALLOWED_IMAGE_TYPES,
  LINK_TYPE_VALUES,
  MAX_IMAGE_SIZE_BYTES,
  RESERVED_SLUGS,
} from "@/lib/constants";
import { normalizeWhatsAppUrl } from "@/lib/utils";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const PHONE_REGEX = /^[+]?[\d\s().-]{6,25}$/;

export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const safeUrlSchema = z
  .string()
  .trim()
  .min(1, "URL is required")
  .max(2048, "URL is too long")
  .refine(
    (val) => {
      const lower = val.toLowerCase();
      return (
        !lower.startsWith("javascript:") &&
        !lower.startsWith("data:") &&
        !lower.startsWith("vbscript:")
      );
    },
    { message: "Unsafe URL scheme is not allowed" }
  )
  .refine(isSafeHttpUrl, {
    message: "URL must start with http:// or https://",
  });

export const optionalSafeUrlSchema = z
  .union([safeUrlSchema, z.literal(""), z.null()])
  .optional()
  .transform((val) => (val && val.trim().length > 0 ? val.trim() : null));

export const hexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_REGEX, "Must be a valid hex color (e.g. #6366F1)");

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters")
  .max(63, "Slug must be 63 characters or fewer")
  .regex(
    SLUG_REGEX,
    "Slug can only contain lowercase letters, numbers, and single hyphens"
  )
  .refine(
    (val) => !(RESERVED_SLUGS as readonly string[]).includes(val),
    { message: "This slug is reserved and cannot be used" }
  );

export const optionalPhoneSchema = z
  .union([
    z
      .string()
      .trim()
      .regex(PHONE_REGEX, "Enter a valid phone number")
      .max(25),
    z.literal(""),
    z.null(),
  ])
  .optional()
  .transform((val) => (val && val.trim().length > 0 ? val.trim() : null));

export const optionalWhatsappSchema = optionalPhoneSchema.transform((val) => {
  if (!val) return null;
  const cleaned = val.replace(/[^\d+]/g, "");
  return cleaned.length > 0 ? cleaned : null;
});

const optionalText = (maxLength: number) =>
  z
    .union([z.string().trim().max(maxLength), z.literal(""), z.null()])
    .optional()
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null));

export const buttonStyleSchema = z.enum([
  "rounded",
  "pill",
  "sharp",
  "glass",
  "outline",
]);

export const fontFamilySchema = z.enum([
  "inter",
  "plus-jakarta",
  "playfair",
  "space-grotesk",
]);

export const templateTypeSchema = z.enum([
  "minimal",
  "modern",
  "luxury",
  "restaurant",
  "retail",
  "professional",
]);

export const nfcStatusSchema = z.enum([
  "ready",
  "programmed",
  "active",
  "disabled",
]);

export const pageConfigSchema = z
  .object({
    tagline: z.string().trim().max(120).optional(),
    badge_text: z.string().trim().max(60).optional(),
    opening_hours: z.string().trim().max(120).optional(),
    show_logo: z.boolean().optional(),
    show_cover: z.boolean().optional(),
    show_description: z.boolean().optional(),
    show_location: z.boolean().optional(),
    show_gallery: z.boolean().optional(),
    show_contact_bar: z.boolean().optional(),
    show_save_contact: z.boolean().optional(),
    show_qr_share: z.boolean().optional(),
    show_powered_by: z.boolean().optional(),
    cover_overlay_opacity: z.number().min(0).max(100).optional(),
    background_overlay_opacity: z.number().min(0).max(100).optional(),
    layout_density: z.enum(["compact", "comfortable", "spacious"]).optional(),
    accent_gradient: z.boolean().optional(),
    cta_label: z.string().trim().max(60).optional(),
    cta_url: safeUrlSchema.optional(),
    highlights: z.array(z.string().trim().max(40)).max(6).optional(),
  })
  .passthrough()
  .default({});

export const galleryImageSchema = z.object({
  url: safeUrlSchema,
  caption: z.string().trim().max(140).optional(),
});

export const businessLinkInputSchema = z.preprocess(
  (raw) => {
    if (
      raw &&
      typeof raw === "object" &&
      (raw as { link_type?: unknown }).link_type === "whatsapp" &&
      typeof (raw as { url?: unknown }).url === "string"
    ) {
      const normalized = normalizeWhatsAppUrl((raw as { url: string }).url);
      return {
        ...(raw as Record<string, unknown>),
        url: normalized || (raw as { url: string }).url,
      };
    }
    return raw;
  },
  z.object({
    id: z.string().uuid().optional(),
    link_type: z.enum(LINK_TYPE_VALUES),
    label: z
      .string()
      .trim()
      .min(1, "Link label is required")
      .max(80, "Label must be 80 characters or fewer"),
    url: safeUrlSchema,
    display_order: z.number().int().min(0).max(1000).default(0),
    is_enabled: z.boolean().default(true),
  })
);

export const createBusinessSchema = z.object({
  business_name: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters")
    .max(120, "Business name is too long"),
  slug: slugSchema,
  category: z.string().trim().min(2, "Category is required").max(80),
  description: optionalText(1000),
  email: z
    .union([
      z.string().trim().email("Enter a valid email address").max(160),
      z.literal(""),
      z.null(),
    ])
    .optional()
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null)),
  phone: optionalPhoneSchema,
  whatsapp: optionalWhatsappSchema,
  address: optionalText(240),
  city: optionalText(100),
  country: optionalText(100),
  logo_url: optionalSafeUrlSchema,
  cover_image_url: optionalSafeUrlSchema,
  background_image_url: optionalSafeUrlSchema,
  gallery_images: z.array(galleryImageSchema).max(12).optional(),
  background_color: hexColorSchema.default("#0A0A0B"),
  primary_color: hexColorSchema.default("#6366F1"),
  secondary_color: hexColorSchema.default("#18181B"),
  text_color: hexColorSchema.default("#FAFAFA"),
  button_style: buttonStyleSchema.default("rounded"),
  font_family: fontFamilySchema.default("inter"),
  template: templateTypeSchema.default("modern"),
  page_config: pageConfigSchema.optional(),
  is_active: z.boolean().default(true),
  nfc_status: nfcStatusSchema.default("ready").optional(),
  links: z.array(businessLinkInputSchema).max(30).optional(),
});

export const updateBusinessSchema = createBusinessSchema.partial().extend({
  business_name: z.string().trim().min(2).max(120).optional(),
  slug: slugSchema.optional(),
  category: z.string().trim().min(2).max(80).optional(),
});

export const reorderLinksSchema = z.object({
  links: z
    .array(businessLinkInputSchema)
    .max(30, "Maximum of 30 links per business"),
});

export const imageUploadValidationSchema = z.object({
  mimeType: z.enum(ALLOWED_IMAGE_TYPES, {
    errorMap: () => ({
      message: "Only PNG, JPEG, WebP, and SVG images are allowed",
    }),
  }),
  size: z
    .number()
    .int()
    .positive("File cannot be empty")
    .max(MAX_IMAGE_SIZE_BYTES, "Image must be 5 MB or smaller"),
  assetKind: z
    .enum(["logo", "cover", "background", "qr", "gallery"])
    .default("logo"),
});

export type CreateBusinessInput = z.infer<typeof createBusinessSchema>;
export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>;
export type BusinessLinkInput = z.infer<typeof businessLinkInputSchema>;
export type ImageUploadValidationInput = z.infer<
  typeof imageUploadValidationSchema
>;
