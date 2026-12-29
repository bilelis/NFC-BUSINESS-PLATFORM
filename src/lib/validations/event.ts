import { z } from "zod";
import { LINK_TYPE_VALUES } from "@/lib/constants";

export const trackEventSchema = z.object({
  business_id: z.string().uuid("Invalid business identifier"),
  event_type: z.enum(["page_view", "qr_scan", "nfc_tap", "link_click"]),
  link_type: z
    .union([z.enum(LINK_TYPE_VALUES), z.string().trim().min(1).max(40), z.null()])
    .optional()
    .transform((val) => val ?? null),
});

export const analyticsQuerySchema = z.object({
  range: z
    .enum(["7", "30", "90", "365"])
    .optional()
    .default("30")
    .transform((v) => Number.parseInt(v, 10)),
  businessId: z.string().uuid().optional(),
});

export type TrackEventInput = z.infer<typeof trackEventSchema>;
export type AnalyticsQueryInput = z.infer<typeof analyticsQuerySchema>;
