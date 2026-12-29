import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  STORAGE_BUCKET,
} from "@/lib/constants";
import type { Database } from "@/types/database";

export type AssetKind = "logo" | "cover" | "background" | "qr" | "gallery";

const MIME_EXTENSION_MAP: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

export interface UploadValidationResult {
  valid: boolean;
  error?: string;
  extension?: string;
}

export function validateImageUpload(
  mimeType: string,
  sizeBytes: number
): UploadValidationResult {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(mimeType)) {
    return {
      valid: false,
      error: "Unsupported file type. Upload PNG, JPEG, WebP, or SVG.",
    };
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return { valid: false, error: "File is empty." };
  }
  if (sizeBytes > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File exceeds maximum size of ${MAX_IMAGE_SIZE_BYTES / (1024 * 1024)} MB.`,
    };
  }
  const extension = MIME_EXTENSION_MAP[mimeType] ?? "png";
  return { valid: true, extension };
}

export function sanitizeStorageSegment(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
}

export function buildAssetPath(
  businessId: string,
  assetKind: AssetKind,
  extension: string
): string {
  const safeId = sanitizeStorageSegment(businessId) || "general";
  const safeExt = extension.replace(/[^a-z0-9]/gi, "").toLowerCase() || "png";
  if (assetKind === "gallery") {
    const unique =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID().slice(0, 8)
        : Math.random().toString(36).slice(2, 10);
    return `${safeId}/gallery/${Date.now()}-${unique}.${safeExt}`;
  }
  return `${safeId}/${assetKind}.${safeExt}`;
}

export function extractStoragePathFromPublicUrl(
  publicUrl: string | null | undefined
): string | null {
  if (!publicUrl) return null;
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = publicUrl.slice(idx + marker.length).split("?")[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

export interface UploadAssetResult {
  path: string;
  publicUrl: string;
}

export async function uploadBusinessAsset(
  supabase: SupabaseClient<Database>,
  params: {
    businessId: string;
    assetKind: AssetKind;
    file: File | Blob | Buffer | Uint8Array;
    contentType: string;
    sizeBytes: number;
    upsert?: boolean;
  }
): Promise<UploadAssetResult> {
  const validation = validateImageUpload(params.contentType, params.sizeBytes);
  if (!validation.valid || !validation.extension) {
    throw new Error(validation.error ?? "Invalid image file.");
  }

  const path = buildAssetPath(
    params.businessId,
    params.assetKind,
    validation.extension
  );

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, params.file, {
      contentType: params.contentType,
      cacheControl: "3600",
      upsert: params.upsert ?? true,
    });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);

  return {
    path,
    publicUrl: `${publicUrl}?v=${Date.now()}`,
  };
}

export async function replaceBusinessAsset(
  supabase: SupabaseClient<Database>,
  params: {
    businessId: string;
    assetKind: AssetKind;
    file: File | Blob | Buffer | Uint8Array;
    contentType: string;
    sizeBytes: number;
    previousPublicUrl?: string | null;
  }
): Promise<UploadAssetResult> {
  const result = await uploadBusinessAsset(supabase, {
    businessId: params.businessId,
    assetKind: params.assetKind,
    file: params.file,
    contentType: params.contentType,
    sizeBytes: params.sizeBytes,
    upsert: true,
  });

  const previousPath = extractStoragePathFromPublicUrl(params.previousPublicUrl);
  if (previousPath && previousPath !== result.path) {
    await supabase.storage.from(STORAGE_BUCKET).remove([previousPath]);
  }

  return result;
}

export async function uploadGalleryAsset(
  supabase: SupabaseClient<Database>,
  params: {
    businessId: string;
    file: File | Blob | Buffer | Uint8Array;
    contentType: string;
    sizeBytes: number;
  }
): Promise<UploadAssetResult> {
  return uploadBusinessAsset(supabase, {
    businessId: params.businessId,
    assetKind: "gallery",
    file: params.file,
    contentType: params.contentType,
    sizeBytes: params.sizeBytes,
    upsert: false,
  });
}

export async function deleteBusinessAsset(
  supabase: SupabaseClient<Database>,
  pathOrPublicUrl: string
): Promise<void> {
  const path =
    extractStoragePathFromPublicUrl(pathOrPublicUrl) ?? pathOrPublicUrl.trim();
  if (!path) return;

  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([path]);
  if (error) {
    throw new Error(`Storage delete failed: ${error.message}`);
  }
}
