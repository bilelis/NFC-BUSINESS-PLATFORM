import { NextRequest, NextResponse } from "next/server";
import { DEMO_SLUGS } from "@/lib/constants";
import { getSiteUrl } from "@/lib/env";
import { generateQrPngBuffer, generateQrSvg } from "@/lib/qr";
import { getPublicBusinessUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { slug: rawSlug } = await params;
  const slug = rawSlug.trim().toLowerCase();

  if (slug.length < 2 || slug.length > 63 || !SLUG_REGEX.test(slug)) {
    return NextResponse.json(
      { success: false, error: "Invalid business slug format." },
      { status: 400 }
    );
  }

  const { searchParams } = request.nextUrl;
  const format = (searchParams.get("format") ?? "png").trim().toLowerCase();
  if (format !== "png" && format !== "svg") {
    return NextResponse.json(
      { success: false, error: "Unsupported format. Use 'png' or 'svg'." },
      { status: 400 }
    );
  }

  const download =
    searchParams.get("download") === "1" ||
    searchParams.get("download") === "true";
  const includeQrSource = searchParams.get("src") === "qr";
  const isDemo =
    searchParams.get("demo") === "1" &&
    (DEMO_SLUGS as readonly string[]).includes(slug);

  const rawSize = Number.parseInt(searchParams.get("size") ?? "512", 10);
  const size = Number.isFinite(rawSize)
    ? Math.min(1024, Math.max(128, rawSize))
    : 512;

  const siteUrl = getSiteUrl();
  // By default QR and NFC share the exact same canonical public URL.
  const targetUrl = isDemo
    ? `${siteUrl}/demo/${encodeURIComponent(slug)}${includeQrSource ? "?src=qr" : ""}`
    : getPublicBusinessUrl(slug, {
        siteUrl,
        source: includeQrSource ? "qr" : undefined,
      });

  const headers: Record<string, string> = {
    "Cache-Control": "public, max-age=3600, s-maxage=86400",
    "X-Content-Type-Options": "nosniff",
  };

  try {
    if (format === "svg") {
      const svg = await generateQrSvg(targetUrl, {
        width: size,
        margin: 2,
        errorCorrectionLevel: "M",
      });
      headers["Content-Type"] = "image/svg+xml; charset=utf-8";
      if (download) {
        headers["Content-Disposition"] = `attachment; filename="${slug}-qr.svg"`;
      }
      return new NextResponse(svg, { status: 200, headers });
    }

    const buffer = await generateQrPngBuffer(targetUrl, {
      width: size,
      margin: 2,
      errorCorrectionLevel: "M",
    });
    headers["Content-Type"] = "image/png";
    if (download) {
      headers["Content-Disposition"] = `attachment; filename="${slug}-qr.png"`;
    }
    return new NextResponse(new Uint8Array(buffer), { status: 200, headers });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to generate QR code." },
      { status: 500 }
    );
  }
}
