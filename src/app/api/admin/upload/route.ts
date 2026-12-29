import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/supabase/admin";
import {
  deleteBusinessAsset,
  extractStoragePathFromPublicUrl,
  replaceBusinessAsset,
  uploadGalleryAsset,
  validateImageUpload,
  type AssetKind,
} from "@/lib/supabase/storage";

const assetKindSchema = z.enum(["logo", "cover", "background", "qr", "gallery"]);

const deleteBodySchema = z.object({
  path: z.string().trim().min(1).optional(),
  publicUrl: z.string().trim().min(1).optional(),
});

function isSafeStoragePath(path: string): boolean {
  const normalized = path.trim();
  if (!normalized || normalized.startsWith("/")) return false;
  if (normalized.includes("..") || normalized.includes("\\")) return false;
  return /^[a-zA-Z0-9._\-/]+$/.test(normalized);
}

export async function POST(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const rawBusinessId = String(formData.get("businessId") ?? "temp").trim();
    const rawAssetKind = String(formData.get("assetKind") ?? "logo").trim();
    const previousPublicUrl = formData.get("previousPublicUrl")
      ? String(formData.get("previousPublicUrl"))
      : null;

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: "Please attach an image file." },
        { status: 400 }
      );
    }

    const parsedKind = assetKindSchema.safeParse(rawAssetKind);
    if (!parsedKind.success) {
      return NextResponse.json(
        { success: false, error: "Invalid asset kind." },
        { status: 400 }
      );
    }

    const validation = validateImageUpload(file.type, file.size);
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.error ?? "Invalid image file." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const safeBusinessId =
      rawBusinessId === "temp"
        ? `temp-${crypto.randomUUID().slice(0, 8)}`
        : rawBusinessId;

    const result =
      parsedKind.data === "gallery"
        ? await uploadGalleryAsset(auth.supabase, {
            businessId: safeBusinessId,
            file: buffer,
            contentType: file.type,
            sizeBytes: file.size,
          })
        : await replaceBusinessAsset(auth.supabase, {
            businessId: safeBusinessId,
            assetKind: parsedKind.data as AssetKind,
            file: buffer,
            contentType: file.type,
            sizeBytes: file.size,
            previousPublicUrl,
          });

    return NextResponse.json({
      success: true,
      data: {
        path: result.path,
        publicUrl: result.publicUrl,
      },
    });
  } catch (err) {
    console.error("[POST /api/admin/upload]", err);
    const message =
      err instanceof Error ? err.message : "Failed to upload image.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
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

  const parsed = deleteBodySchema.safeParse(body);
  if (!parsed.success || (!parsed.data.path && !parsed.data.publicUrl)) {
    return NextResponse.json(
      { success: false, error: "Provide a storage path or publicUrl to delete." },
      { status: 400 }
    );
  }

  const candidatePath =
    parsed.data.path ??
    extractStoragePathFromPublicUrl(parsed.data.publicUrl) ??
    "";

  if (!isSafeStoragePath(candidatePath)) {
    return NextResponse.json(
      { success: false, error: "Invalid storage path." },
      { status: 400 }
    );
  }

  try {
    await deleteBusinessAsset(auth.supabase, candidatePath);
    return NextResponse.json({
      success: true,
      data: { deleted: candidatePath },
    });
  } catch (err) {
    console.error("[DELETE /api/admin/upload]", err);
    const message =
      err instanceof Error ? err.message : "Failed to delete asset.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
