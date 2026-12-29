import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  formatUrl,
  getPublicBusinessUrl,
  isValidHexColor,
  normalizeWhatsAppUrl,
  safeHref,
  slugify,
} from "@/lib/utils";

describe("slugify()", () => {
  it("converts names with accents, punctuation, and extra spaces into clean slugs", () => {
    expect(slugify("Café de l'Atlas!")).toBe("cafe-de-l-atlas");
    expect(slugify("  Amine Barber Studio  ")).toBe("amine-barber-studio");
    expect(slugify("Noor Beauty & Spa")).toBe("noor-beauty-spa");
    expect(slugify("Maison__Zellige---2026")).toBe("maison-zellige-2026");
  });

  it("truncates slugs to 64 characters", () => {
    expect(slugify("a".repeat(100)).length).toBe(64);
  });
});

describe("formatUrl()", () => {
  it("adds https:// to bare domains and preserves explicit http/https", () => {
    expect(formatUrl("example.com")).toBe("https://example.com");
    expect(formatUrl("https://example.com/menu")).toBe(
      "https://example.com/menu"
    );
    expect(formatUrl("http://localhost:3000")).toBe("http://localhost:3000");
    expect(formatUrl("//cdn.example.com/img.png")).toBe(
      "https://cdn.example.com/img.png"
    );
  });

  it("returns empty string for unsafe or empty schemes", () => {
    expect(formatUrl("")).toBe("");
    expect(formatUrl("   ")).toBe("");
    expect(formatUrl("javascript:alert(1)")).toBe("");
    expect(formatUrl("data:text/html,hi")).toBe("");
    expect(formatUrl("vbscript:msgbox(1)")).toBe("");
    expect(formatUrl("file:///etc/hosts")).toBe("");
  });
});

describe("getPublicBusinessUrl()", () => {
  it("builds canonical public URLs with optional source query parameter", () => {
    expect(
      getPublicBusinessUrl("Amine-Barber", {
        siteUrl: "https://nextap.example/",
      })
    ).toBe("https://nextap.example/amine-barber");

    expect(
      getPublicBusinessUrl("amine-barber", {
        siteUrl: "https://nextap.example",
        source: "qr",
      })
    ).toBe("https://nextap.example/amine-barber?src=qr");

    expect(
      getPublicBusinessUrl("amine-barber", {
        siteUrl: "https://nextap.example",
        source: "nfc",
      })
    ).toBe("https://nextap.example/amine-barber?src=nfc");
  });
});

describe("isValidHexColor()", () => {
  it("accepts 3-, 6-, and 8-digit hex colors", () => {
    expect(isValidHexColor("#fff")).toBe(true);
    expect(isValidHexColor("#6366F1")).toBe(true);
    expect(isValidHexColor("#0A0A0BCC")).toBe(true);
    expect(isValidHexColor(" #123456 ")).toBe(true);
  });

  it("rejects invalid hex color strings", () => {
    expect(isValidHexColor("#12")).toBe(false);
    expect(isValidHexColor("#12345")).toBe(false);
    expect(isValidHexColor("6366F1")).toBe(false);
    expect(isValidHexColor("#ZZZZZZ")).toBe(false);
    expect(isValidHexColor("transparent")).toBe(false);
  });
});

describe("safeHref()", () => {
  it("allows safe http, https, relative paths, mailto, and tel links", () => {
    expect(safeHref("https://example.com")).toBe("https://example.com/");
    expect(safeHref("http://example.com/path")).toBe(
      "http://example.com/path"
    );
    expect(safeHref("/demo/restaurant")).toBe("/demo/restaurant");
    expect(safeHref("mailto:hello@example.com")).toBe(
      "mailto:hello@example.com"
    );
    expect(safeHref("tel:+212600000000")).toBe("tel:+212600000000");
  });

  it("neutralizes unsafe or malformed href values to #", () => {
    expect(safeHref(null)).toBe("#");
    expect(safeHref(undefined)).toBe("#");
    expect(safeHref("")).toBe("#");
    expect(safeHref("//evil.example.com")).toBe("#");
    expect(safeHref("javascript:alert(1)")).toBe("#");
    expect(safeHref("data:text/html,<script>alert(1)</script>")).toBe("#");
    expect(safeHref("vbscript:msgbox(1)")).toBe("#");
    expect(safeHref("not a url")).toBe("#");
  });
});

describe("env client inlining guard", () => {
  it("uses static process.env dot-access in src/lib/env.ts so Next.js inlines NEXT_PUBLIC_* vars", () => {
    const envSource = readFileSync(
      path.resolve(process.cwd(), "src/lib/env.ts"),
      "utf8"
    );
    expect(envSource).not.toContain("process.env[");
    expect(envSource).toContain("process.env.NEXT_PUBLIC_SUPABASE_URL");
    expect(envSource).toContain("process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY");
  });
});

describe("normalizeWhatsAppUrl()", () => {
  it("converts international phone numbers into wa.me links", () => {
    expect(normalizeWhatsAppUrl("+212 6 12 34 56 78")).toBe(
      "https://wa.me/212612345678"
    );
    expect(normalizeWhatsAppUrl("0033612345678")).toBe(
      "https://wa.me/33612345678"
    );
    expect(
      normalizeWhatsAppUrl("+212612345678", "Hello!")
    ).toBe("https://wa.me/212612345678?text=Hello!");
  });

  it("preserves safe existing wa.me URLs and blocks unsafe schemes", () => {
    expect(normalizeWhatsAppUrl("https://wa.me/212600000000")).toBe(
      "https://wa.me/212600000000"
    );
    expect(normalizeWhatsAppUrl("http://wa.me/212600000000")).toBe(
      "https://wa.me/212600000000"
    );
    expect(normalizeWhatsAppUrl("javascript:alert(1)")).toBe("");
    expect(normalizeWhatsAppUrl("data:text/html,hi")).toBe("");
    expect(normalizeWhatsAppUrl("")).toBe("");
  });
});
