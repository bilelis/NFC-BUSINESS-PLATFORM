import { describe, expect, it } from "vitest";
import {
  MAX_IMAGE_SIZE_BYTES,
  RESERVED_SLUGS,
} from "@/lib/constants";
import {
  businessLinkInputSchema,
  createBusinessSchema,
  hexColorSchema,
  imageUploadValidationSchema,
  isSafeHttpUrl,
  optionalWhatsappSchema,
  safeUrlSchema,
  slugSchema,
  updateBusinessSchema,
} from "@/lib/validations/business";
import {
  contactMessageSchema,
  updateContactMessageStatusSchema,
} from "@/lib/validations/contact";
import {
  analyticsQuerySchema,
  trackEventSchema,
} from "@/lib/validations/event";
import {
  pricingPlanSchema,
  siteSettingsSchema,
} from "@/lib/validations/settings";

describe("business validation schemas", () => {
  it("accepts a valid business payload and applies defaults", () => {
    const result = createBusinessSchema.safeParse({
      business_name: "Amine Barber Studio",
      slug: "amine-barber",
      category: "Barbershop",
      description: "Modern grooming in Casablanca.",
      email: "hello@aminebarber.example",
      phone: "+212 600-000-000",
      whatsapp: "+212 600 000 000",
      logo_url: "https://example.com/logo.png",
      primary_color: "#D4AF37",
      links: [
        {
          link_type: "whatsapp",
          label: "Book on WhatsApp",
          url: "https://wa.me/212600000000",
          display_order: 0,
          is_enabled: true,
        },
        {
          link_type: "google_reviews",
          label: "Leave a Review",
          url: "https://g.page/r/amine-barber/review",
          display_order: 1,
          is_enabled: true,
        },
      ],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.slug).toBe("amine-barber");
      expect(result.data.whatsapp).toBe("+212600000000");
      expect(result.data.background_color).toBe("#0A0A0B");
      expect(result.data.button_style).toBe("rounded");
      expect(result.data.font_family).toBe("inter");
      expect(result.data.template).toBe("modern");
      expect(result.data.is_active).toBe(true);
      expect(result.data.links).toHaveLength(2);
    }
  });

  it("rejects every reserved slug", () => {
    for (const reserved of RESERVED_SLUGS) {
      const result = slugSchema.safeParse(reserved);
      expect(result.success, `Expected reserved slug "${reserved}" to fail`).toBe(
        false
      );
    }
  });

  it("normalizes uppercase slug input to lowercase and rejects invalid slug formats", () => {
    const normalized = slugSchema.safeParse("  Cafe-Atlas  ");
    expect(normalized.success).toBe(true);
    if (normalized.success) {
      expect(normalized.data).toBe("cafe-atlas");
    }

    expect(slugSchema.safeParse("a".repeat(63)).success).toBe(true);

    const invalidSlugs = [
      "a",
      "-leading-hyphen",
      "trailing-hyphen-",
      "double--hyphen",
      "has spaces",
      "invalid!!slug",
      "under_score",
      "a".repeat(64),
      "../admin",
    ];

    for (const slug of invalidSlugs) {
      const result = slugSchema.safeParse(slug);
      expect(result.success, `Expected invalid slug "${slug}" to fail`).toBe(
        false
      );
    }
  });

  it("blocks javascript:, data:, vbscript:, file:, and non-HTTP URLs", () => {
    const unsafeUrls = [
      "javascript:alert(1)",
      "JAVASCRIPT:alert(document.cookie)",
      "data:text/html,<script>alert(1)</script>",
      "DATA:image/svg+xml;base64,PHN2Zz4=",
      "vbscript:msgbox(1)",
      "file:///etc/passwd",
      "ftp://example.com/file",
      "//evil.example.com/path",
      "not a url",
      "",
    ];

    for (const url of unsafeUrls) {
      expect(isSafeHttpUrl(url), `isSafeHttpUrl(${url})`).toBe(false);
      expect(safeUrlSchema.safeParse(url).success, `safeUrlSchema(${url})`).toBe(
        false
      );
    }

    expect(safeUrlSchema.safeParse("https://example.com/page").success).toBe(
      true
    );
    expect(safeUrlSchema.safeParse("http://localhost:3000/test").success).toBe(
      true
    );
  });

  it("rejects unsafe link URLs inside business creation and link schemas", () => {
    const badLink = businessLinkInputSchema.safeParse({
      link_type: "website",
      label: "Unsafe",
      url: "javascript:alert('xss')",
      display_order: 0,
      is_enabled: true,
    });
    expect(badLink.success).toBe(false);

    const badLogo = createBusinessSchema.safeParse({
      business_name: "Demo Biz",
      slug: "demo-biz",
      category: "Retail Store",
      logo_url: "data:image/svg+xml,<svg onload=alert(1)>",
    });
    expect(badLogo.success).toBe(false);
  });

  it("validates hex colors properly", () => {
    expect(hexColorSchema.safeParse("#fff").success).toBe(true);
    expect(hexColorSchema.safeParse("#6366F1").success).toBe(true);
    expect(hexColorSchema.safeParse("#0a0a0b").success).toBe(true);

    expect(hexColorSchema.safeParse("6366F1").success).toBe(false);
    expect(hexColorSchema.safeParse("#12").success).toBe(false);
    expect(hexColorSchema.safeParse("#GGGGGG").success).toBe(false);
    expect(hexColorSchema.safeParse("red").success).toBe(false);
    expect(hexColorSchema.safeParse("rgb(0,0,0)").success).toBe(false);
  });

  it("validates image upload MIME types and 5MB size limit", () => {
    for (const mimeType of [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/svg+xml",
    ]) {
      const ok = imageUploadValidationSchema.safeParse({
        mimeType,
        size: 1024,
        assetKind: "logo",
      });
      expect(ok.success, `Expected MIME ${mimeType} to pass`).toBe(true);
    }

    expect(
      imageUploadValidationSchema.safeParse({
        mimeType: "image/png",
        size: MAX_IMAGE_SIZE_BYTES,
        assetKind: "cover",
      }).success
    ).toBe(true);

    expect(
      imageUploadValidationSchema.safeParse({
        mimeType: "image/png",
        size: MAX_IMAGE_SIZE_BYTES + 1,
        assetKind: "cover",
      }).success
    ).toBe(false);

    expect(
      imageUploadValidationSchema.safeParse({
        mimeType: "image/png",
        size: 0,
        assetKind: "logo",
      }).success
    ).toBe(false);

    expect(
      imageUploadValidationSchema.safeParse({
        mimeType: "application/pdf",
        size: 1024,
        assetKind: "logo",
      }).success
    ).toBe(false);

    expect(
      imageUploadValidationSchema.safeParse({
        mimeType: "text/html",
        size: 512,
        assetKind: "background",
      }).success
    ).toBe(false);
  });

  it("normalizes WhatsApp numbers and supports partial updates", () => {
    expect(optionalWhatsappSchema.parse("+212 (600) 11-22-33")).toBe(
      "+212600112233"
    );
    expect(optionalWhatsappSchema.parse("")).toBeNull();

    const patch = updateBusinessSchema.safeParse({ is_active: false });
    expect(patch.success).toBe(true);
  });

  it("normalizes WhatsApp phone numbers inside businessLinkInputSchema and validates gallery_images", () => {
    const waLink = createBusinessSchema.safeParse({
      business_name: "Salon Atlas",
      slug: "salon-atlas",
      category: "Beauty Salon",
      whatsapp: "+212 6 12 34 56 78",
      links: [
        {
          link_type: "whatsapp",
          label: "Chat on WhatsApp",
          url: "+212 6 12 34 56 78",
          display_order: 0,
          is_enabled: true,
        },
      ],
      gallery_images: [
        { url: "https://example.com/photo1.jpg", caption: "Interior" },
        { url: "https://example.com/photo2.jpg" },
      ],
    });
    expect(waLink.success).toBe(true);
    if (waLink.success) {
      expect(waLink.data.links?.[0]?.url).toBe("https://wa.me/212612345678");
      expect(waLink.data.gallery_images?.length).toBe(2);
    }

    const unsafeGallery = createBusinessSchema.safeParse({
      business_name: "Salon Atlas",
      slug: "salon-atlas",
      category: "Beauty Salon",
      gallery_images: [{ url: "javascript:alert(1)" }],
    });
    expect(unsafeGallery.success).toBe(false);

    const tooManyGallery = createBusinessSchema.safeParse({
      business_name: "Salon Atlas",
      slug: "salon-atlas",
      category: "Beauty Salon",
      gallery_images: Array.from({ length: 13 }, (_, i) => ({
        url: `https://example.com/p${i}.jpg`,
      })),
    });
    expect(tooManyGallery.success).toBe(false);

    expect(
      imageUploadValidationSchema.safeParse({
        mimeType: "image/jpeg",
        size: 1024,
        assetKind: "gallery",
      }).success
    ).toBe(true);
  });
});

describe("contact validation schemas", () => {
  it("accepts a valid contact submission and transforms empty optionals to null", () => {
    const result = contactMessageSchema.safeParse({
      name: "Salma Bennani",
      email: "salma@example.com",
      phone: "",
      business_type: "",
      message: "We would like to order 5 NFC cards for our boutique.",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.phone).toBeNull();
      expect(result.data.business_type).toBeNull();
    }
  });

  it("rejects invalid email, short name, and too-short message", () => {
    expect(
      contactMessageSchema.safeParse({
        name: "A",
        email: "not-an-email",
        message: "short",
      }).success
    ).toBe(false);
  });

  it("validates allowed contact message statuses", () => {
    expect(
      updateContactMessageStatusSchema.safeParse({ status: "new" }).success
    ).toBe(true);
    expect(
      updateContactMessageStatusSchema.safeParse({ status: "read" }).success
    ).toBe(true);
    expect(
      updateContactMessageStatusSchema.safeParse({ status: "archived" }).success
    ).toBe(true);
    expect(
      updateContactMessageStatusSchema.safeParse({ status: "deleted" }).success
    ).toBe(false);
  });
});

describe("event validation schemas", () => {
  const validUuid = "550e8400-e29b-41d4-a716-446655440000";

  it("accepts valid tracking events", () => {
    for (const eventType of [
      "page_view",
      "qr_scan",
      "nfc_tap",
      "link_click",
    ] as const) {
      const res = trackEventSchema.safeParse({
        business_id: validUuid,
        event_type: eventType,
        link_type: eventType === "link_click" ? "whatsapp" : undefined,
      });
      expect(res.success).toBe(true);
      if (res.success && eventType !== "link_click") {
        expect(res.data.link_type).toBeNull();
      }
    }
  });

  it("rejects invalid UUID and unknown event_type", () => {
    expect(
      trackEventSchema.safeParse({
        business_id: "not-a-uuid",
        event_type: "page_view",
      }).success
    ).toBe(false);

    expect(
      trackEventSchema.safeParse({
        business_id: validUuid,
        event_type: "review_submitted",
      }).success
    ).toBe(false);
  });

  it("parses analytics query range cleanly", () => {
    const defaultQuery = analyticsQuerySchema.safeParse({});
    expect(defaultQuery.success).toBe(true);
    if (defaultQuery.success) {
      expect(defaultQuery.data.range).toBe(30);
    }

    const validQuery = analyticsQuerySchema.safeParse({
      range: "90",
      businessId: validUuid,
    });
    expect(validQuery.success).toBe(true);
    if (validQuery.success) {
      expect(validQuery.data.range).toBe(90);
    }

    expect(analyticsQuerySchema.safeParse({ range: "12" }).success).toBe(false);
  });
});

describe("settings validation schemas", () => {
  it("accepts nullable pricing plans and normalizes WhatsApp", () => {
    const result = siteSettingsSchema.safeParse({
      brand_name: "NexTap",
      contact_email: "contact@nextap.example",
      contact_whatsapp: "+212 6 12 34 56 78",
      pricing_plans: [
        {
          id: "starter",
          name: "Starter",
          price: null,
          price_label: "Contact us",
          features: ["1 NFC Smart Card", "Dynamic QR Code"],
          highlighted: false,
        },
        {
          id: "business",
          name: "Business",
          price: 150,
          price_label: "150 MAD",
          currency: "MAD",
          billing_period: "one-time",
          features: ["Custom Branding", "Analytics Dashboard"],
          highlighted: true,
        },
      ],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.contact_whatsapp).toBe("+212612345678");
      expect(result.data.pricing_plans).toHaveLength(2);
      expect(result.data.pricing_plans[0].price).toBeNull();
    }
  });

  it("rejects negative prices and invalid brand names", () => {
    expect(
      pricingPlanSchema.safeParse({
        id: "bad",
        name: "Bad Plan",
        price: -10,
        price_label: "-10",
        features: [],
      }).success
    ).toBe(false);

    expect(
      siteSettingsSchema.safeParse({
        brand_name: "N",
        contact_email: "invalid",
      }).success
    ).toBe(false);
  });
});
