"use client";

import * as React from "react";
import { ImagePlus, Loader2, RefreshCw, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } from "@/lib/constants";
import type { AssetKind } from "@/lib/supabase/storage";

interface ImageUploadFieldProps {
  label: string;
  description?: string;
  value: string | null | undefined;
  onChange: (nextUrl: string | null) => void;
  businessId?: string;
  assetKind: Exclude<AssetKind, "qr">;
  aspectClassName?: string;
}

export function ImageUploadField({
  label,
  description,
  value,
  onChange,
  businessId,
  assetKind,
  aspectClassName = "aspect-video",
}: ImageUploadFieldProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);

  async function uploadFile(file: File) {
    if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      toast.error("Unsupported file type. Use PNG, JPEG, WebP, or SVG.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("businessId", businessId || "temp");
      formData.append("assetKind", assetKind);
      if (value) {
        formData.append("previousPublicUrl", value);
      }

      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        success: boolean;
        data?: { publicUrl: string; path: string };
        error?: string;
      };

      if (!response.ok || !payload.success || !payload.data) {
        throw new Error(payload.error ?? "Upload failed.");
      }

      onChange(payload.data.publicUrl);
      toast.success(`${label} uploaded.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function handleRemove() {
    if (!value) return;
    setRemoving(true);
    try {
      const response = await fetch("/api/admin/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicUrl: value }),
      });

      if (!response.ok) {
        // Still clear the field if the object wasn't in our bucket (e.g. external URL)
        onChange(null);
        toast.info(`${label} cleared.`);
        return;
      }

      onChange(null);
      toast.success(`${label} removed.`);
    } catch {
      onChange(null);
      toast.info(`${label} cleared.`);
    } finally {
      setRemoving(false);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void uploadFile(file);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium leading-none">{label}</p>
          {description && (
            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void uploadFile(file);
        }}
      />

      {value ? (
        <div className="group relative overflow-hidden rounded-xl border border-border bg-muted/30">
          <div className={cn("relative w-full overflow-hidden bg-muted/50", aspectClassName)}>
            <img
              src={value}
              alt={label}
              className={cn(
                "h-full w-full",
                assetKind === "logo" ? "object-contain p-4" : "object-cover"
              )}
            />
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-card/90 p-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-[40px] flex-1 sm:min-h-[34px] sm:flex-none"
              disabled={uploading || removing}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Replace
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-[40px] flex-1 text-destructive hover:bg-destructive/10 hover:text-destructive sm:min-h-[34px] sm:flex-none"
              disabled={uploading || removing}
              onClick={() => void handleRemove()}
            >
              {removing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-7 text-center transition-colors",
            dragOver
              ? "border-primary bg-primary/8"
              : "border-border bg-muted/20 hover:border-primary/50 hover:bg-muted/40"
          )}
        >
          {uploading ? (
            <>
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <p className="text-xs font-medium text-foreground">Uploading image...</p>
            </>
          ) : (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-muted-foreground">
                {dragOver ? (
                  <Upload className="h-4.5 w-4.5 text-primary" />
                ) : (
                  <ImagePlus className="h-4.5 w-4.5" />
                )}
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-foreground">
                  Click to upload or drag &amp; drop
                </p>
                <p className="text-[11px] text-muted-foreground">
                  PNG, JPEG, WebP or SVG (max 5 MB)
                </p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
