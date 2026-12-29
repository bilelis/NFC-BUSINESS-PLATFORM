import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/supabase/admin";
import { createBusinessSchema } from "@/lib/validations/business";
import {
  generateCardCode,
  getPublicBusinessUrl,
  normalizeWhatsAppUrl,
} from "@/lib/utils";
import type {
  Business,
  BusinessCard,
  BusinessLink,
  BusinessWithRelations,
  PageConfig,
} from "@/types";

function normalizeCard(
  rel: BusinessCard | BusinessCard[] | null | undefined
): BusinessCard | null {
  if (!rel) return null;
  if (Array.isArray(rel)) return rel[0] ?? null;
  return rel;
}

function normalizeBusiness(
  row: Business & {
    business_links?: BusinessLink[] | null;
    business_cards?: BusinessCard | BusinessCard[] | null;
  }
): BusinessWithRelations {
  const { business_links, business_cards, ...rest } = row;
  const sortedLinks = [...(business_links ?? [])].sort(
    (a, b) => a.display_order - b.display_order
  );
  return {
    ...rest,
    business_links: sortedLinks,
    business_card: normalizeCard(business_cards),
  };
}

function sanitizePostgrestFilter(value: string): string {
  return value.replace(/[%,()\\]/g, "").trim();
}

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  try {
    const searchParams = request.nextUrl.searchParams;
    const rawSearch = searchParams.get("search") ?? "";
    const search = sanitizePostgrestFilter(rawSearch);
    const category = searchParams.get("category")?.trim() ?? "";
    const status = searchParams.get("status")?.trim() ?? "all";
    const page = Math.max(
      1,
      Number.parseInt(searchParams.get("page") ?? "1", 10) || 1
    );
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(searchParams.get("limit") ?? "12", 10) || 12)
    );
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = auth.supabase
      .from("businesses")
      .select("*, business_links(*), business_cards(*)", { count: "exact" })
      .order("created_at", { ascending: false });

    if (search.length > 0) {
      query = query.or(
        `business_name.ilike.%${search}%,slug.ilike.%${search}%,city.ilike.%${search}%`
      );
    }

    if (category && category !== "all") {
      query = query.eq("category", category);
    }

    if (status === "active") {
      query = query.eq("is_active", true);
    } else if (status === "inactive") {
      query = query.eq("is_active", false);
    }

    const { data, error, count } = await query.range(from, to);

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    const items = (data ?? []).map((row) =>
      normalizeBusiness(
        row as unknown as Business & {
          business_links?: BusinessLink[] | null;
          business_cards?: BusinessCard | BusinessCard[] | null;
        }
      )
    );

    const total = count ?? items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json({
      success: true,
      data: {
        items,
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      },
    });
  } catch (err) {
    console.error("[GET /api/admin/businesses]", err);
    return NextResponse.json(
      { success: false, error: "Failed to load businesses." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = createBusinessSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: "Validation failed. Please check the highlighted fields.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { links = [], nfc_status = "ready", ...businessData } = parsed.data;

  try {
    // 1. Insert the business row
    const { data: createdBusiness, error: businessError } = await auth.supabase
      .from("businesses")
      .insert({
        ...businessData,
        gallery_images: businessData.gallery_images ?? [],
        page_config: (businessData.page_config ?? {}) as PageConfig,
      })
      .select("*")
      .single();

    if (businessError) {
      if (businessError.code === "23505") {
        return NextResponse.json(
          {
            success: false,
            error: `The slug "${businessData.slug}" is already in use. Please choose a unique slug.`,
            details: { slug: ["This slug is already taken."] },
          },
          { status: 409 }
        );
      }
      if (businessError.code === "23514") {
        return NextResponse.json(
          {
            success: false,
            error: "One or more values violate database constraints.",
          },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { success: false, error: businessError.message },
        { status: 500 }
      );
    }

    // 2. Insert non-empty links (and auto-generate WhatsApp button if number provided)
    let insertedLinks: BusinessLink[] = [];
    const normalizedLinks = links
      .filter((link) => link.url.trim().length > 0)
      .map((link) => ({
        ...link,
        url:
          link.link_type === "whatsapp"
            ? normalizeWhatsAppUrl(link.url)
            : link.url.trim(),
      }))
      .filter((link) => link.url.length > 0);

    const hasWhatsappLink = normalizedLinks.some(
      (link) => link.link_type === "whatsapp"
    );
    if (!hasWhatsappLink && businessData.whatsapp) {
      const autoWaUrl = normalizeWhatsAppUrl(businessData.whatsapp);
      if (autoWaUrl) {
        normalizedLinks.unshift({
          link_type: "whatsapp",
          label: "Chat on WhatsApp",
          url: autoWaUrl,
          display_order: 0,
          is_enabled: true,
        });
      }
    }

    if (normalizedLinks.length > 0) {
      const linkRows = normalizedLinks.map((link, index) => ({
        business_id: createdBusiness.id,
        link_type: link.link_type,
        label: link.label.trim(),
        url: link.url,
        display_order: index,
        is_enabled: link.is_enabled,
      }));

      const { data: linksData, error: linksError } = await auth.supabase
        .from("business_links")
        .insert(linkRows)
        .select("*");

      if (linksError) {
        await auth.supabase
          .from("businesses")
          .delete()
          .eq("id", createdBusiness.id);
        return NextResponse.json(
          { success: false, error: `Failed to save links: ${linksError.message}` },
          { status: 500 }
        );
      }

      insertedLinks = (linksData ?? []).sort(
        (a, b) => a.display_order - b.display_order
      );
    }

    // 3. Auto-create business_cards record with unique code & stable public URL
    const publicUrl = getPublicBusinessUrl(createdBusiness.slug);
    let createdCard: BusinessCard | null = null;
    let cardErrorMessage: string | null = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      const cardCode = generateCardCode(createdBusiness.slug);
      const { data: cardData, error: cardError } = await auth.supabase
        .from("business_cards")
        .insert({
          business_id: createdBusiness.id,
          card_code: cardCode,
          public_url: publicUrl,
          qr_code_url: `/api/qr/${createdBusiness.slug}`,
          nfc_status,
        })
        .select("*")
        .single();

      if (!cardError && cardData) {
        createdCard = cardData;
        cardErrorMessage = null;
        break;
      }

      cardErrorMessage = cardError?.message ?? "Failed to create NFC card record.";
      if (cardError?.code !== "23505") {
        break;
      }
    }

    if (!createdCard) {
      await auth.supabase
        .from("businesses")
        .delete()
        .eq("id", createdBusiness.id);
      return NextResponse.json(
        {
          success: false,
          error: cardErrorMessage ?? "Failed to create NFC card record.",
        },
        { status: 500 }
      );
    }

    const result: BusinessWithRelations = {
      ...createdBusiness,
      business_links: insertedLinks,
      business_card: createdCard,
    };

    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/admin/businesses]", err);
    return NextResponse.json(
      { success: false, error: "Failed to create business." },
      { status: 500 }
    );
  }
}
