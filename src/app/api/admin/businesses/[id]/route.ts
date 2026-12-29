import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/supabase/admin";
import { updateBusinessSchema } from "@/lib/validations/business";
import { STORAGE_BUCKET } from "@/lib/constants";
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

const uuidSchema = z.string().uuid("Invalid business ID.");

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

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { success: false, error: "Invalid business ID." },
      { status: 400 }
    );
  }

  try {
    const { data, error } = await auth.supabase
      .from("businesses")
      .select("*, business_links(*), business_cards(*)")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { success: false, error: "Business not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: normalizeBusiness(
        data as unknown as Business & {
          business_links?: BusinessLink[] | null;
          business_cards?: BusinessCard | BusinessCard[] | null;
        }
      ),
    });
  } catch (err) {
    console.error("[GET /api/admin/businesses/[id]]", err);
    return NextResponse.json(
      { success: false, error: "Failed to load business." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { success: false, error: "Invalid business ID." },
      { status: 400 }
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

  const parsed = updateBusinessSchema.safeParse(body);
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

  try {
    const { data: existing, error: existingError } = await auth.supabase
      .from("businesses")
      .select("*, business_cards(*)")
      .eq("id", id)
      .maybeSingle();

    if (existingError) {
      return NextResponse.json(
        { success: false, error: existingError.message },
        { status: 500 }
      );
    }

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Business not found." },
        { status: 404 }
      );
    }

    const { links, nfc_status, ...businessUpdates } = parsed.data;
    const slugChanged =
      businessUpdates.slug !== undefined &&
      businessUpdates.slug !== existing.slug;

    // 1. Update business fields if any provided
    if (Object.keys(businessUpdates).length > 0) {
      const { page_config, ...scalarUpdates } = businessUpdates;
      const updatePayload = {
        ...scalarUpdates,
        ...(page_config !== undefined
          ? { page_config: page_config as PageConfig }
          : {}),
      };
      const { error: updateError } = await auth.supabase
        .from("businesses")
        .update(updatePayload)
        .eq("id", id);

      if (updateError) {
        if (updateError.code === "23505") {
          return NextResponse.json(
            {
              success: false,
              error: `The slug "${businessUpdates.slug}" is already in use.`,
              details: { slug: ["This slug is already taken."] },
            },
            { status: 409 }
          );
        }
        return NextResponse.json(
          { success: false, error: updateError.message },
          { status: 500 }
        );
      }
    }

    // 2. Sync business_links if provided
    if (links !== undefined) {
      const { error: deleteLinksError } = await auth.supabase
        .from("business_links")
        .delete()
        .eq("business_id", id);

      if (deleteLinksError) {
        return NextResponse.json(
          {
            success: false,
            error: `Failed to sync links: ${deleteLinksError.message}`,
          },
          { status: 500 }
        );
      }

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
      const nextWhatsapp =
        businessUpdates.whatsapp !== undefined
          ? businessUpdates.whatsapp
          : existing.whatsapp;
      if (
        !hasWhatsappLink &&
        businessUpdates.whatsapp &&
        nextWhatsapp &&
        normalizeWhatsAppUrl(nextWhatsapp)
      ) {
        normalizedLinks.unshift({
          link_type: "whatsapp",
          label: "Chat on WhatsApp",
          url: normalizeWhatsAppUrl(nextWhatsapp),
          display_order: 0,
          is_enabled: true,
        });
      }

      if (normalizedLinks.length > 0) {
        const rows = normalizedLinks.map((link, index) => ({
          business_id: id,
          link_type: link.link_type,
          label: link.label.trim(),
          url: link.url,
          display_order: index,
          is_enabled: link.is_enabled,
        }));

        const { error: insertLinksError } = await auth.supabase
          .from("business_links")
          .insert(rows);

        if (insertLinksError) {
          return NextResponse.json(
            {
              success: false,
              error: `Failed to save links: ${insertLinksError.message}`,
            },
            { status: 500 }
          );
        }
      }
    }

    // 3. Update business_card (keep public_url stable unless slug actually changed)
    const existingCard = normalizeCard(
      (existing as unknown as { business_cards?: BusinessCard | BusinessCard[] | null })
        .business_cards
    );
    const nextSlug = businessUpdates.slug ?? existing.slug;

    if (existingCard) {
      const cardPatch: {
        nfc_status?: typeof nfc_status;
        public_url?: string;
        qr_code_url?: string;
      } = {};

      if (nfc_status !== undefined) {
        cardPatch.nfc_status = nfc_status;
      }
      if (slugChanged) {
        cardPatch.public_url = getPublicBusinessUrl(nextSlug);
        cardPatch.qr_code_url = `/api/qr/${nextSlug}`;
      }

      if (Object.keys(cardPatch).length > 0) {
        const { error: cardUpdateError } = await auth.supabase
          .from("business_cards")
          .update(cardPatch)
          .eq("business_id", id);

        if (cardUpdateError) {
          return NextResponse.json(
            {
              success: false,
              error: `Failed to update NFC card: ${cardUpdateError.message}`,
            },
            { status: 500 }
          );
        }
      }
    } else if (nfc_status !== undefined || slugChanged) {
      await auth.supabase.from("business_cards").insert({
        business_id: id,
        card_code: generateCardCode(nextSlug),
        public_url: getPublicBusinessUrl(nextSlug),
        qr_code_url: `/api/qr/${nextSlug}`,
        nfc_status: nfc_status ?? "ready",
      });
    }

    // 4. Return fresh record with relations
    const { data: updated, error: fetchError } = await auth.supabase
      .from("businesses")
      .select("*, business_links(*), business_cards(*)")
      .eq("id", id)
      .single();

    if (fetchError) {
      return NextResponse.json(
        { success: false, error: fetchError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: normalizeBusiness(
        updated as unknown as Business & {
          business_links?: BusinessLink[] | null;
          business_cards?: BusinessCard | BusinessCard[] | null;
        }
      ),
    });
  } catch (err) {
    console.error("[PATCH /api/admin/businesses/[id]]", err);
    return NextResponse.json(
      { success: false, error: "Failed to update business." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { success: false, error: "Invalid business ID." },
      { status: 400 }
    );
  }

  try {
    const { data: deleted, error } = await auth.supabase
      .from("businesses")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Business not found." },
        { status: 404 }
      );
    }

    // Best-effort cleanup of stored assets in business-assets/{id} and {id}/gallery
    try {
      const { data: files } = await auth.supabase.storage
        .from(STORAGE_BUCKET)
        .list(id);
      if (files && files.length > 0) {
        const paths = files
          .filter((file) => file.id !== null)
          .map((file) => `${id}/${file.name}`);
        if (paths.length > 0) {
          await auth.supabase.storage.from(STORAGE_BUCKET).remove(paths);
        }
      }
      const { data: galleryFiles } = await auth.supabase.storage
        .from(STORAGE_BUCKET)
        .list(`${id}/gallery`);
      if (galleryFiles && galleryFiles.length > 0) {
        const galleryPaths = galleryFiles
          .filter((file) => file.id !== null)
          .map((file) => `${id}/gallery/${file.name}`);
        if (galleryPaths.length > 0) {
          await auth.supabase.storage.from(STORAGE_BUCKET).remove(galleryPaths);
        }
      }
    } catch (storageErr) {
      console.warn(
        "[DELETE /api/admin/businesses/[id]] Storage cleanup warning:",
        storageErr
      );
    }

    return NextResponse.json({ success: true, data: { id } });
  } catch (err) {
    console.error("[DELETE /api/admin/businesses/[id]]", err);
    return NextResponse.json(
      { success: false, error: "Failed to delete business." },
      { status: 500 }
    );
  }
}
