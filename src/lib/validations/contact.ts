import { z } from "zod";
import { optionalPhoneSchema } from "./business";

export const contactMessageSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name")
    .max(120, "Name is too long"),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(160),
  phone: optionalPhoneSchema,
  business_type: z
    .union([z.string().trim().max(100), z.literal(""), z.null()])
    .optional()
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null)),
  message: z
    .string()
    .trim()
    .min(10, "Please share a few details (at least 10 characters)")
    .max(2000, "Message must be 2000 characters or fewer"),
});

export const updateContactMessageStatusSchema = z.object({
  status: z.enum(["new", "read", "archived"]),
});

export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
export type UpdateContactMessageStatusInput = z.infer<
  typeof updateContactMessageStatusSchema
>;
