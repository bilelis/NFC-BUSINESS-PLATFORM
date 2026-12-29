import { describe, expect, it } from "vitest";
import {
  generateQrDataUrl,
  generateQrPngBuffer,
  generateQrSvg,
} from "@/lib/qr";

const PNG_MAGIC_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

describe("QR code generation", () => {
  const sampleUrl = "https://nextap.example/amine-barber";

  it("generates a valid PNG buffer with PNG magic bytes", async () => {
    const buffer = await generateQrPngBuffer(sampleUrl, { width: 256 });

    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(100);
    expect(buffer.subarray(0, 8).equals(PNG_MAGIC_BYTES)).toBe(true);
  });

  it("generates a valid PNG DataURL", async () => {
    const dataUrl = await generateQrDataUrl(sampleUrl, {
      width: 256,
      darkColor: "#111111",
      lightColor: "#FFFFFF",
    });

    expect(dataUrl.startsWith("data:image/png;base64,")).toBe(true);
    const base64Part = dataUrl.replace("data:image/png;base64,", "");
    const decoded = Buffer.from(base64Part, "base64");
    expect(decoded.subarray(0, 8).equals(PNG_MAGIC_BYTES)).toBe(true);
  });

  it("generates a valid SVG string", async () => {
    const svg = await generateQrSvg(sampleUrl, {
      width: 300,
      margin: 1,
    });

    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");
    expect(svg).toContain("viewBox=");
  });

  it("rejects empty or whitespace-only QR content", async () => {
    await expect(generateQrPngBuffer("   ")).rejects.toThrow(
      /cannot be empty/i
    );
    await expect(generateQrDataUrl("")).rejects.toThrow(/cannot be empty/i);
    await expect(generateQrSvg("  \n")).rejects.toThrow(/cannot be empty/i);
  });
});
