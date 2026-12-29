import { z } from "zod";
import { optionalWhatsappSchema } from "./business";

export const pricingPlanSchema = z.object({
  id: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1, "Plan name is required").max(80),
  tagline: z.string().trim().max(120).optional(),
  price: z.number().nonnegative().nullable(),
  price_label: z.string().trim().min(1).max(60),
  currency: z.string().trim().max(10).optional(),
  billing_period: z.string().trim().max(40).optional(),
  description: z.string().trim().max(300).optional(),
  features: z.array(z.string().trim().min(1).max(160)).max(20),
  highlighted: z.boolean().optional(),
  cta_label: z.string().trim().max(50).optional(),
});

export const siteSettingsSchema = z.object({
  brand_name: z
    .string()
    .trim()
    .min(2, "Brand name must be at least 2 characters")
    .max(80),
  contact_email: z
    .union([
      z.string().trim().email("Enter a valid email address").max(160),
      z.literal(""),
      z.null(),
    ])
    .optional()
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null)),
  contact_whatsapp: optionalWhatsappSchema,
  pricing_plans: z.array(pricingPlanSchema).max(6).default([]),
});

export type PricingPlanInput = z.infer<typeof pricingPlanSchema>;
export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;
