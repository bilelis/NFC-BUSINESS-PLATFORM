"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Images,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import type { GalleryImage } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface GalleryUploadFieldProps {
  value: GalleryImage[];
  onChange: (next: GalleryImage[]) => void;
  businessId?: string;
  maxImages?: number;
}

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
]);

export function GalleryUploadField({
  value,
  onChange,
  businessId,
  maxImages = 12,
}: GalleryUploadFieldProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState<{
    done: number;
    total: number;
  } | null>(null);
  const [removingIndex, setRemovingIndex] = React.useState<number | null>(null);

  const remaining = Math.max(0, maxImages - value.length);

  async function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList).slice(0, remaining);
    if (fileList.length > remaining) {
      toast.warning(`Maximum ${maxImages} gallery photos allowed. Uploading first ${remaining}.`);
    }

    const validFiles = files.filter((file) => {
      if (!ALLOWED_TYPES.has(file.type)) {
        toast.error(`"${file.name}" skipped: use PNG, JPEG, WebP, or SVG.`);
        return false;
      }
      if (file.size > MAX_SIZE_BYTES) {
        toast.error(`"${file.name}" skipped: exceeds 5 MB limit.`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) {
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setUploading(true);
    setUploadProgress({ done: 0, total: validFiles.length });
    const uploaded: GalleryImage[] = [];

    try {
      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        const formData = new FormData();
        formData.append("file", file);
        formData.append("assetKind", "gallery");
        formData.append("businessId", businessId || "temp");

        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
        });
        const json = (await res.json()) as {
          success: boolean;
          data?: { path: string; publicUrl: string };
          error?: string;
        };

        if (!res.ok || !json.success || !json.data) {
          toast.error(json.error ?? `Failed to upload "${file.name}".`);
        } else {
          uploaded.push({
            url: json.data.publicUrl,
            caption: "",
          });
        }
        setUploadProgress({ done: i + 1, total: validFiles.length });
      }

      if (uploaded.length > 0) {
        onChange([...value, ...uploaded].slice(0, maxImages));
        toast.success(
          `${uploaded.length} gallery photo${uploaded.length > 1 ? "s" : ""} uploaded.`
        );
      }
    } catch {
      toast.error("Unexpected error while uploading gallery photos.");
    } finally {
      setUploading(false);
      setUploadProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  }

  function handleCaptionChange(index: number, caption: string) {
    const next = value.map((item, i) =>
      i === index ? { ...item, caption } : item
    );
    onChange(next);
  }

  async function handleRemove(index: number) {
    const item = value[index];
    if (!item) return;

    setRemovingIndex(index);
    try {
      await fetch("/api/admin/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicUrl: item.url }),
      }).catch(() => undefined);

      onChange(value.filter((_, i) => i !== index));
      toast.success("Photo removed from gallery.");
    } finally {
      setRemovingIndex(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="min-w-0">
          <Label className="flex items-center gap-1.5 text-sm font-medium">
            <Images className="h-4 w-4 shrink-0 text-primary" />
            Photo Gallery
          </Label>
          <p className="text-[11px] text-muted-foreground">
            Upload up to {maxImages} pictures (products, interior, menu, team). PNG/JPEG/WebP/SVG, max 5 MB each.
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            {value.length} / {maxImages}
          </span>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="hidden"
            onChange={(e) => void handleFilesSelected(e)}
            disabled={uploading || remaining === 0}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-[40px] sm:min-h-[34px]"
            onClick={() => inputRef.current?.click()}
            disabled={uploading || remaining === 0}
          >
            {uploading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {uploadProgress
                  ? `Uploading ${uploadProgress.done}/${uploadProgress.total}...`
                  : "Uploading..."}
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5" />
                Add Photos
              </>
            )}
          </Button>
        </div>
      </div>

      {value.length === 0 ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-6 py-8 text-center transition-colors hover:border-primary/50 hover:bg-primary/5"
        >
          <Images className="h-7 w-7 text-muted-foreground/60" />
          <div>
            <p className="text-xs font-medium text-foreground">
              Click to select multiple gallery photos
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Displayed in a responsive grid with fullscreen lightbox on the business page
            </p>
          </div>
        </button>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {value.map((item, idx) => (
            <div
              key={`${item.url}-${idx}`}
              className="group overflow-hidden rounded-xl border border-border bg-muted/20"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                <img
                  src={item.url}
                  alt={item.caption || `Gallery photo ${idx + 1}`}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute left-2 top-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                  #{idx + 1}
                </span>
                <div className="absolute right-2 top-2 flex items-center gap-1">
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="h-8 w-8 bg-black/65 text-white hover:bg-black/80 sm:h-6 sm:w-6"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    aria-label="Move photo left"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="h-8 w-8 bg-black/65 text-white hover:bg-black/80 sm:h-6 sm:w-6"
                    disabled={idx === value.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    aria-label="Move photo right"
                  >
                    <ArrowRight className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="h-8 w-8 sm:h-6 sm:w-6"
                    disabled={removingIndex === idx}
                    onClick={() => void handleRemove(idx)}
                    aria-label="Remove photo"
                  >
                    {removingIndex === idx ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin sm:h-3 sm:w-3" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                    )}
                  </Button>
                </div>
              </div>
              <div className="p-2">
                <Input
                  value={item.caption ?? ""}
                  onChange={(e) => handleCaptionChange(idx, e.target.value)}
                  placeholder="Optional caption..."
                  maxLength={140}
                  className="h-9 text-base sm:h-8 sm:text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
