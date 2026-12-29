"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Link2,
  Loader2,
  Nfc,
  Palette,
  Plus,
  QrCode,
  Save,
  SlidersHorizontal,
  Store,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  BUSINESS_CATEGORIES,
  BUTTON_STYLES,
  DEFAULT_BRAND_COLORS,
  FONT_OPTIONS,
  LINK_TYPES,
  LINK_TYPE_VALUES,
  NFC_STATUSES,
  PAGE_TEMPLATES,
  RESERVED_SLUGS,
} from "@/lib/constants";
import {
  formatUrl,
  getPublicBusinessUrl,
  normalizeWhatsAppUrl,
  slugify,
} from "@/lib/utils";
import type {
  BusinessWithRelations,
  ButtonStyle,
  FontFamily,
  GalleryImage,
  LinkType,
  NfcStatus,
  TemplateType,
} from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { ImageUploadField } from "./image-upload-field";
import { GalleryUploadField } from "./gallery-upload-field";
import { BusinessLivePreview } from "./business-live-preview";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const formLinkSchema = z.object({
  link_type: z.enum(LINK_TYPE_VALUES),
  label: z.string().max(80),
  url: z.string().max(2048),
  is_enabled: z.boolean(),
});

const formGalleryImageSchema = z.object({
  url: z.string().min(1),
  caption: z.string().max(140).optional(),
});

const businessFormSchema = z.object({
  business_name: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters")
    .max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters")
    .max(63, "Slug must be 63 characters or fewer")
    .regex(SLUG_REGEX, "Use lowercase letters, numbers, and single hyphens only")
    .refine((v) => !(RESERVED_SLUGS as readonly string[]).includes(v), {
      message: "This slug is reserved by the platform",
    }),
  category: z.string().trim().min(2, "Select a category").max(80),
  description: z.string().max(1000),
  email: z.string().max(160),
  phone: z.string().max(25),
  whatsapp: z.string().max(25),
  address: z.string().max(240),
  city: z.string().max(100),
  country: z.string().max(100),
  logo_url: z.string().nullable(),
  cover_image_url: z.string().nullable(),
  background_image_url: z.string().nullable(),
  gallery_images: z.array(formGalleryImageSchema).max(12),
  background_color: z.string().regex(HEX_REGEX, "Valid hex color required"),
  primary_color: z.string().regex(HEX_REGEX, "Valid hex color required"),
  secondary_color: z.string().regex(HEX_REGEX, "Valid hex color required"),
  text_color: z.string().regex(HEX_REGEX, "Valid hex color required"),
  button_style: z.enum(["rounded", "pill", "sharp", "glass", "outline"]),
  font_family: z.enum(["inter", "plus-jakarta", "playfair", "space-grotesk"]),
  template: z.enum([
    "minimal",
    "modern",
    "luxury",
    "restaurant",
    "retail",
    "professional",
  ]),
  is_active: z.boolean(),
  nfc_status: z.enum(["ready", "programmed", "active", "disabled"]),
  tagline: z.string().max(120),
  badge_text: z.string().max(60),
  opening_hours: z.string().max(120),
  background_position: z.enum(["cover", "contain", "center", "top"]),
  layout_density: z.enum(["compact", "comfortable", "spacious"]),
  animations_enabled: z.boolean(),
  show_logo: z.boolean(),
  show_cover: z.boolean(),
  show_description: z.boolean(),
  show_location: z.boolean(),
  show_gallery: z.boolean(),
  show_contact_bar: z.boolean(),
  show_save_contact: z.boolean(),
  show_qr_share: z.boolean(),
  show_powered_by: z.boolean(),
  links: z.array(formLinkSchema),
});

type BusinessFormValues = z.infer<typeof businessFormSchema>;

const PRESET_LINK_TYPES = LINK_TYPES.filter((t) => t.value !== "custom");

function buildInitialLinks(
  business?: BusinessWithRelations
): BusinessFormValues["links"] {
  const existing = business?.business_links ?? [];
  const usedIds = new Set<string>();
  const result: BusinessFormValues["links"] = [];

  // Preserve saved ordering first
  for (const link of [...existing].sort(
    (a, b) => a.display_order - b.display_order
  )) {
    usedIds.add(link.id);
    result.push({
      link_type: link.link_type,
      label: link.label,
      url: link.url,
      is_enabled: link.is_enabled,
    });
  }

  // Ensure every standard platform has an editable optional slot
  const presentTypes = new Set(result.map((l) => l.link_type));
  for (const preset of PRESET_LINK_TYPES) {
    if (!presentTypes.has(preset.value)) {
      result.push({
        link_type: preset.value,
        label: preset.defaultLabel,
        url: "",
        is_enabled: true,
      });
    }
  }

  return result;
}

function getDefaultValues(
  business?: BusinessWithRelations
): BusinessFormValues {
  const cfg = business?.page_config ?? {};
  const bgPos =
    typeof cfg.background_position === "string" &&
    ["cover", "contain", "center", "top"].includes(cfg.background_position)
      ? (cfg.background_position as "cover" | "contain" | "center" | "top")
      : "cover";

  return {
    business_name: business?.business_name ?? "",
    slug: business?.slug ?? "",
    category: business?.category ?? BUSINESS_CATEGORIES[0],
    description: business?.description ?? "",
    email: business?.email ?? "",
    phone: business?.phone ?? "",
    whatsapp: business?.whatsapp ?? "",
    address: business?.address ?? "",
    city: business?.city ?? "",
    country: business?.country ?? "",
    logo_url: business?.logo_url ?? null,
    cover_image_url: business?.cover_image_url ?? null,
    background_image_url: business?.background_image_url ?? null,
    gallery_images: Array.isArray(business?.gallery_images)
      ? (business.gallery_images as GalleryImage[]).filter((g) => g?.url)
      : [],
    background_color:
      business?.background_color ?? DEFAULT_BRAND_COLORS.background_color,
    primary_color:
      business?.primary_color ?? DEFAULT_BRAND_COLORS.primary_color,
    secondary_color:
      business?.secondary_color ?? DEFAULT_BRAND_COLORS.secondary_color,
    text_color: business?.text_color ?? DEFAULT_BRAND_COLORS.text_color,
    button_style: (business?.button_style ?? "rounded") as ButtonStyle,
    font_family: (business?.font_family ?? "inter") as FontFamily,
    template: (business?.template ?? "modern") as TemplateType,
    is_active: business?.is_active ?? true,
    nfc_status: (business?.business_card?.nfc_status ?? "ready") as NfcStatus,
    tagline: typeof cfg.tagline === "string" ? cfg.tagline : "",
    badge_text: typeof cfg.badge_text === "string" ? cfg.badge_text : "",
    opening_hours:
      typeof cfg.opening_hours === "string" ? cfg.opening_hours : "",
    background_position: bgPos,
    layout_density:
      cfg.layout_density === "compact" || cfg.layout_density === "spacious"
        ? cfg.layout_density
        : "comfortable",
    animations_enabled: cfg.animations_enabled !== false,
    show_logo: cfg.show_logo !== false,
    show_cover: cfg.show_cover !== false,
    show_description: cfg.show_description !== false,
    show_location: cfg.show_location !== false,
    show_gallery: cfg.show_gallery !== false,
    show_contact_bar: cfg.show_contact_bar !== false,
    show_save_contact: cfg.show_save_contact !== false,
    show_qr_share: cfg.show_qr_share !== false,
    show_powered_by: cfg.show_powered_by !== false,
    links: buildInitialLinks(business),
  };
}

interface ColorPickerFieldProps {
  label: string;
  value: string;
  onChange: (next: string) => void;
  error?: string;
}

function ColorPickerField({
  label,
  value,
  onChange,
  error,
}: ColorPickerFieldProps) {
  const safeSwatch = HEX_REGEX.test(value) ? value : "#000000";
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium">{label}</Label>
      <div className="flex items-center gap-2">
        <label className="relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-input shadow-xs">
          <input
            type="color"
            value={safeSwatch}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="absolute inset-0 h-14 w-14 -translate-x-2 -translate-y-2 cursor-pointer border-0 bg-transparent p-0"
            aria-label={`Pick ${label}`}
          />
          <span
            className="h-full w-full"
            style={{ backgroundColor: safeSwatch }}
          />
        </label>
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#6366F1"
          className="font-mono text-base uppercase sm:text-xs"
        />
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

interface BusinessFormProps {
  mode: "create" | "edit";
  initialBusiness?: BusinessWithRelations;
  siteUrl: string;
}

export function BusinessForm({
  mode,
  initialBusiness,
  siteUrl,
}: BusinessFormProps) {
  const router = useRouter();
  const [slugTouched, setSlugTouched] = React.useState(mode === "edit");
  const [saving, setSaving] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState("identity");
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [copiedField, setCopiedField] = React.useState<string | null>(null);
  const [qrImgError, setQrImgError] = React.useState(false);

  const form = useForm<BusinessFormValues>({
    resolver: zodResolver(businessFormSchema),
    defaultValues: getDefaultValues(initialBusiness),
    mode: "onBlur",
  });

  const { fields, append, remove, swap } = useFieldArray({
    control: form.control,
    name: "links",
  });

  const values = form.watch();
  const currentSlug = values.slug || slugify(values.business_name);
  const stableUrl =
    mode === "edit" && initialBusiness?.business_card?.public_url
      ? initialBusiness.business_card.public_url
      : getPublicBusinessUrl(currentSlug || "your-business", { siteUrl });

  React.useEffect(() => {
    setQrImgError(false);
  }, [initialBusiness?.slug]);

  function handleNameChange(nextName: string) {
    form.setValue("business_name", nextName, { shouldDirty: true });
    if (!slugTouched) {
      form.setValue("slug", slugify(nextName), {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  }

  function handleWhatsappNumberChange(nextValue: string) {
    form.setValue("whatsapp", nextValue, { shouldDirty: true });
    const normalizedUrl = normalizeWhatsAppUrl(nextValue);
    const currentLinks = form.getValues("links");
    const waIndex = currentLinks.findIndex((l) => l.link_type === "whatsapp");
    if (waIndex !== -1) {
      form.setValue(`links.${waIndex}.url`, normalizedUrl, {
        shouldDirty: true,
      });
      if (normalizedUrl && !currentLinks[waIndex].label.trim()) {
        form.setValue(`links.${waIndex}.label`, "Chat on WhatsApp", {
          shouldDirty: true,
        });
      }
      if (normalizedUrl) {
        form.setValue(`links.${waIndex}.is_enabled`, true, {
          shouldDirty: true,
        });
      }
    }
  }

  const autoWhatsappPreviewUrl = values.whatsapp
    ? normalizeWhatsAppUrl(values.whatsapp)
    : "";

  async function handleCopy(label: string, text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(key);
      toast.success(`${label} copied.`);
      setTimeout(() => setCopiedField(null), 1600);
    } catch {
      toast.error("Failed to copy to clipboard.");
    }
  }

  async function onSubmit(data: BusinessFormValues) {
    setSaving(true);
    try {
      // Prepare and normalize non-empty links with sequential display_order
      const normalizedLinks = data.links
        .map((link) => {
          const rawUrl = link.url.trim();
          const finalUrl = rawUrl
            ? link.link_type === "whatsapp"
              ? normalizeWhatsAppUrl(rawUrl)
              : formatUrl(rawUrl)
            : "";
          return {
            ...link,
            url: finalUrl,
            label:
              link.label.trim() ||
              LINK_TYPES.find((t) => t.value === link.link_type)?.defaultLabel ||
              "Open Link",
          };
        })
        .filter((link) => link.url.length > 0)
        .map((link, index) => ({
          link_type: link.link_type,
          label: link.label,
          url: link.url,
          display_order: index,
          is_enabled: link.is_enabled,
        }));

      const payload = {
        business_name: data.business_name.trim(),
        slug: data.slug.trim().toLowerCase(),
        category: data.category,
        description: data.description.trim() || null,
        email: data.email.trim() || null,
        phone: data.phone.trim() || null,
        whatsapp: data.whatsapp.trim() || null,
        address: data.address.trim() || null,
        city: data.city.trim() || null,
        country: data.country.trim() || null,
        logo_url: data.logo_url || null,
        cover_image_url: data.cover_image_url || null,
        background_image_url: data.background_image_url || null,
        gallery_images: data.gallery_images
          .filter((img) => img.url.trim().length > 0)
          .map((img) => ({
            url: img.url.trim(),
            ...(img.caption?.trim() ? { caption: img.caption.trim() } : {}),
          })),
        background_color: data.background_color,
        primary_color: data.primary_color,
        secondary_color: data.secondary_color,
        text_color: data.text_color,
        button_style: data.button_style,
        font_family: data.font_family,
        template: data.template,
        is_active: data.is_active,
        nfc_status: data.nfc_status,
        page_config: {
          ...(initialBusiness?.page_config ?? {}),
          tagline: data.tagline.trim() || undefined,
          badge_text: data.badge_text.trim() || undefined,
          opening_hours: data.opening_hours.trim() || undefined,
          background_position: data.background_position,
          layout_density: data.layout_density,
          animations_enabled: data.animations_enabled,
          show_logo: data.show_logo,
          show_cover: data.show_cover,
          show_description: data.show_description,
          show_location: data.show_location,
          show_gallery: data.show_gallery,
          show_contact_bar: data.show_contact_bar,
          show_save_contact: data.show_save_contact,
          show_qr_share: data.show_qr_share,
          show_powered_by: data.show_powered_by,
        },
        links: normalizedLinks,
      };

      const endpoint =
        mode === "create"
          ? "/api/admin/businesses"
          : `/api/admin/businesses/${initialBusiness?.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = (await response.json()) as {
        success: boolean;
        data?: BusinessWithRelations;
        error?: string;
        details?: Record<string, string[] | undefined>;
      };

      if (!response.ok || !result.success || !result.data) {
        if (result.details?.slug?.[0]) {
          form.setError("slug", { message: result.details.slug[0] });
          setActiveTab("identity");
        }
        throw new Error(result.error ?? "Failed to save business.");
      }

      if (mode === "create") {
        toast.success("Business created with NFC card & QR code ready!");
        router.push(`/admin/businesses/${result.data.id}?created=1`);
        router.refresh();
      } else {
        toast.success("Changes saved successfully.");
        router.refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save business.");
    } finally {
      setSaving(false);
    }
  }

  const configuredLinksCount = values.links.filter(
    (l) => l.url.trim().length > 0
  ).length;

  const previewData = {
    business_name: values.business_name,
    slug: currentSlug,
    category: values.category,
    description: values.description,
    city: values.city,
    country: values.country,
    logo_url: values.logo_url,
    cover_image_url: values.cover_image_url,
    background_image_url: values.background_image_url,
    background_color: values.background_color,
    primary_color: values.primary_color,
    secondary_color: values.secondary_color,
    text_color: values.text_color,
    button_style: values.button_style,
    font_family: values.font_family,
    template: values.template,
    tagline: values.tagline,
    badge_text: values.badge_text,
    background_position: values.background_position,
    layout_density: values.layout_density,
    show_logo: values.show_logo,
    show_cover: values.show_cover,
    show_description: values.show_description,
    show_location: values.show_location,
    show_gallery: values.show_gallery,
    gallery_images: values.gallery_images,
    links: values.links,
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            asChild
            variant="outline"
            size="icon"
            className="h-10 w-10 shrink-0 sm:h-9 sm:w-9"
          >
            <Link href="/admin/businesses" aria-label="Back to businesses">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-lg font-bold tracking-tight sm:text-2xl">
                {mode === "create"
                  ? "Create Business Page"
                  : values.business_name || "Edit Business"}
              </h1>
              <Badge variant={values.is_active ? "success" : "secondary"}>
                {values.is_active ? "Active" : "Inactive"}
              </Badge>
            </div>
            <p className="truncate font-mono text-xs text-muted-foreground">
              /{currentSlug || "slug-preview"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-[40px] flex-1 sm:flex-none xl:hidden"
            onClick={() => setPreviewOpen(true)}
          >
            <Eye className="h-3.5 w-3.5" />
            Live Preview
          </Button>
          {mode === "edit" && initialBusiness && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="min-h-[40px] flex-1 sm:min-h-[36px] sm:flex-none"
            >
              <a
                href={`/${encodeURIComponent(initialBusiness.slug)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Live
              </a>
            </Button>
          )}
          <Button
            type="submit"
            size="sm"
            disabled={saving}
            className="min-h-[40px] w-full sm:min-h-[36px] sm:w-auto"
          >
            {saving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                {mode === "create" ? "Create Business" : "Save Changes"}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Main 2-column layout: 5-Tab Form + Sticky Live Preview */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="overflow-x-auto no-scrollbar pb-1 -mx-3 px-3 sm:mx-0 sm:px-0">
              <TabsList className="flex h-auto w-max min-w-full justify-start gap-1 p-1">
                <TabsTrigger value="identity" className="min-h-[38px] shrink-0 text-xs sm:text-sm">
                  <Store className="h-3.5 w-3.5" />
                  1. Identity
                </TabsTrigger>
                <TabsTrigger value="branding" className="min-h-[38px] shrink-0 text-xs sm:text-sm">
                  <Palette className="h-3.5 w-3.5" />
                  2. Branding &amp; Gallery
                </TabsTrigger>
                <TabsTrigger value="links" className="min-h-[38px] shrink-0 text-xs sm:text-sm">
                  <Link2 className="h-3.5 w-3.5" />
                  3. Social Links
                  {configuredLinksCount > 0 && (
                    <span className="ml-1 rounded-full bg-primary/15 px-1.5 text-[10px] font-semibold text-primary">
                      {configuredLinksCount}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="layout" className="min-h-[38px] shrink-0 text-xs sm:text-sm">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  4. Page Config
                </TabsTrigger>
                <TabsTrigger value="nfc" className="min-h-[38px] shrink-0 text-xs sm:text-sm">
                  <Nfc className="h-3.5 w-3.5" />
                  5. NFC &amp; QR
                </TabsTrigger>
              </TabsList>
            </div>

            {/* SECTION 1: Business Identity */}
            <TabsContent value="identity">
              <Card>
                <CardHeader>
                  <CardTitle>Business Identity</CardTitle>
                  <CardDescription>
                    Core details, unique public slug, and contact information.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="business_name">Business Name *</Label>
                      <Input
                        id="business_name"
                        placeholder="e.g. Café Lumière"
                        className="text-base sm:text-sm"
                        value={values.business_name}
                        onChange={(e) => handleNameChange(e.target.value)}
                      />
                      {form.formState.errors.business_name && (
                        <p className="text-xs text-destructive">
                          {form.formState.errors.business_name.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="slug">Unique Public Slug *</Label>
                      <div className="flex items-center">
                        <span className="flex h-10 items-center rounded-l-lg border border-r-0 border-input bg-muted px-3 font-mono text-xs text-muted-foreground">
                          /
                        </span>
                        <Input
                          id="slug"
                          className="rounded-l-none font-mono text-base sm:text-xs"
                          placeholder="cafe-lumiere"
                          {...form.register("slug", {
                            onChange: () => setSlugTouched(true),
                          })}
                        />
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Lowercase letters, numbers, and hyphens. Printed on QR &amp; NFC cards.
                      </p>
                      {form.formState.errors.slug && (
                        <p className="text-xs text-destructive">
                          {form.formState.errors.slug.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Category *</Label>
                      <Controller
                        control={form.control}
                        name="category"
                        render={({ field }) => (
                          <Select value={field.value} onValueChange={field.onChange}>
                            <SelectTrigger className="min-h-[40px] text-base sm:text-sm">
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                              {BUSINESS_CATEGORIES.map((cat) => (
                                <SelectItem key={cat} value={cat}>
                                  {cat}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-4 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm font-medium">Page Active</p>
                        <p className="truncate text-xs text-muted-foreground">
                          Publicly reachable via /{currentSlug || "slug"}
                        </p>
                      </div>
                      <Controller
                        control={form.control}
                        name="is_active"
                        render={({ field }) => (
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        )}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="description">Short Description</Label>
                    <Textarea
                      id="description"
                      rows={3}
                      className="text-base sm:text-sm"
                      placeholder="Brief introduction displayed below the business name..."
                      {...form.register("description")}
                    />
                  </div>

                  <Separator />

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        className="text-base sm:text-sm"
                        placeholder="contact@business.com"
                        {...form.register("email")}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        className="text-base sm:text-sm"
                        placeholder="+212 6 00 00 00 00"
                        {...form.register("phone")}
                      />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <Label htmlFor="whatsapp">WhatsApp Number (auto-creates button)</Label>
                      <Input
                        id="whatsapp"
                        className="text-base sm:text-sm"
                        placeholder="+212 6 12 34 56 78"
                        value={values.whatsapp}
                        onChange={(e) => handleWhatsappNumberChange(e.target.value)}
                      />
                      {autoWhatsappPreviewUrl && (
                        <div className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-700 dark:text-emerald-300">
                          <span className="min-w-0 truncate font-mono">
                            Button ready: {autoWhatsappPreviewUrl}
                          </span>
                          <a
                            href={autoWhatsappPreviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 font-semibold underline underline-offset-2"
                          >
                            Test
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5 sm:col-span-3">
                      <Label htmlFor="address">Street Address</Label>
                      <Input
                        id="address"
                        className="text-base sm:text-sm"
                        placeholder="123 Boulevard d'Anfa"
                        {...form.register("address")}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="city">City</Label>
                      <Input
                        id="city"
                        className="text-base sm:text-sm"
                        placeholder="Casablanca"
                        {...form.register("city")}
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="country">Country</Label>
                      <Input
                        id="country"
                        className="text-base sm:text-sm"
                        placeholder="Morocco"
                        {...form.register("country")}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* SECTION 2: Branding */}
            <TabsContent value="branding">
              <Card>
                <CardHeader>
                  <CardTitle>Branding &amp; Visuals</CardTitle>
                  <CardDescription>
                    Upload assets to Supabase Storage and customize the page palette.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-5 md:grid-cols-3">
                    <ImageUploadField
                      label="Logo"
                      description="Square mark (PNG/SVG)"
                      value={values.logo_url}
                      onChange={(url) =>
                        form.setValue("logo_url", url, { shouldDirty: true })
                      }
                      businessId={initialBusiness?.id ?? currentSlug}
                      assetKind="logo"
                      aspectClassName="aspect-square"
                    />
                    <ImageUploadField
                      label="Cover Image"
                      description="Top hero banner (16:9)"
                      value={values.cover_image_url}
                      onChange={(url) =>
                        form.setValue("cover_image_url", url, {
                          shouldDirty: true,
                        })
                      }
                      businessId={initialBusiness?.id ?? currentSlug}
                      assetKind="cover"
                      aspectClassName="aspect-square md:aspect-video"
                    />
                    <ImageUploadField
                      label="Background Image"
                      description="Optional full-page texture"
                      value={values.background_image_url}
                      onChange={(url) =>
                        form.setValue("background_image_url", url, {
                          shouldDirty: true,
                        })
                      }
                      businessId={initialBusiness?.id ?? currentSlug}
                      assetKind="background"
                      aspectClassName="aspect-square md:aspect-video"
                    />
                  </div>

                  <Separator />

                  <GalleryUploadField
                    value={values.gallery_images}
                    onChange={(next) =>
                      form.setValue("gallery_images", next, {
                        shouldDirty: true,
                      })
                    }
                    businessId={initialBusiness?.id ?? currentSlug}
                  />

                  <Separator />

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <ColorPickerField
                      label="Background Color"
                      value={values.background_color}
                      onChange={(val) =>
                        form.setValue("background_color", val, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      error={form.formState.errors.background_color?.message}
                    />
                    <ColorPickerField
                      label="Primary Accent"
                      value={values.primary_color}
                      onChange={(val) =>
                        form.setValue("primary_color", val, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      error={form.formState.errors.primary_color?.message}
                    />
                    <ColorPickerField
                      label="Secondary Surface"
                      value={values.secondary_color}
                      onChange={(val) =>
                        form.setValue("secondary_color", val, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      error={form.formState.errors.secondary_color?.message}
                    />
                    <ColorPickerField
                      label="Text Color"
                      value={values.text_color}
                      onChange={(val) =>
                        form.setValue("text_color", val, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      error={form.formState.errors.text_color?.message}
                    />
                  </div>

                  <Separator />

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label>Button Style</Label>
                      <Controller
                        control={form.control}
                        name="button_style"
                        render={({ field }) => (
                          <Select value={field.value} onValueChange={field.onChange}>
                            <SelectTrigger className="min-h-[40px] text-base sm:text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {BUTTON_STYLES.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label} — {opt.description}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>Typography</Label>
                      <Controller
                        control={form.control}
                        name="font_family"
                        render={({ field }) => (
                          <Select value={field.value} onValueChange={field.onChange}>
                            <SelectTrigger className="min-h-[40px] text-base sm:text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {FONT_OPTIONS.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>Template Preset</Label>
                      <Controller
                        control={form.control}
                        name="template"
                        render={({ field }) => (
                          <Select value={field.value} onValueChange={field.onChange}>
                            <SelectTrigger className="min-h-[40px] text-base sm:text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {PAGE_TEMPLATES.map((tpl) => (
                                <SelectItem key={tpl.value} value={tpl.value}>
                                  {tpl.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* SECTION 3: Social Links */}
            <TabsContent value="links">
              <Card>
                <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <CardTitle>Social &amp; Action Links</CardTitle>
                    <CardDescription>
                      Only non-empty, enabled links are saved and displayed on the public page.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-[40px] w-full shrink-0 sm:min-h-[36px] sm:w-auto"
                    onClick={() =>
                      append({
                        link_type: "custom",
                        label: "Custom Link",
                        url: "",
                        is_enabled: true,
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Custom Link
                  </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                  {fields.map((field, index) => {
                    const currentType = values.links[index]?.link_type as LinkType;
                    const meta =
                      LINK_TYPES.find((t) => t.value === currentType) ??
                      LINK_TYPES[LINK_TYPES.length - 1];
                    return (
                      <div
                        key={field.id}
                        className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: meta.color }}
                            />
                            <span className="text-sm font-medium">{meta.label}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              {values.links[index]?.is_enabled ? "Visible" : "Hidden"}
                            </span>
                            <Controller
                              control={form.control}
                              name={`links.${index}.is_enabled`}
                              render={({ field: sw }) => (
                                <Switch
                                  checked={sw.value}
                                  onCheckedChange={sw.onChange}
                                />
                              )}
                            />
                            {currentType === "custom" && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => remove(index)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-[1fr_1.8fr]">
                          <Input
                            className="text-base sm:text-sm"
                            placeholder={meta.defaultLabel}
                            {...form.register(`links.${index}.label`)}
                          />
                          <Input
                            className="text-base sm:text-sm"
                            placeholder={
                              currentType === "whatsapp"
                                ? "+212 6 00 00 00 00 or https://wa.me/212600000000"
                                : meta.placeholder
                            }
                            {...form.register(`links.${index}.url`)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </TabsContent>

            {/* SECTION 4: Landing Page Configuration */}
            <TabsContent value="layout">
              <Card>
                <CardHeader>
                  <CardTitle>Landing Page Configuration</CardTitle>
                  <CardDescription>
                    Customize layout templates, hero copy, image positioning, and button order.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Template Cards */}
                  <div className="space-y-2">
                    <Label>Template Layout</Label>
                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {PAGE_TEMPLATES.map((tpl) => {
                        const selected = values.template === tpl.value;
                        return (
                          <button
                            key={tpl.value}
                            type="button"
                            onClick={() =>
                              form.setValue("template", tpl.value, {
                                shouldDirty: true,
                              })
                            }
                            className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                              selected
                                ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                                : "border-border bg-muted/20 hover:border-primary/40"
                            }`}
                          >
                            <p className="text-sm font-semibold">{tpl.label}</p>
                            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                              {tpl.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Separator />

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="tagline">Subtitle / Tagline Override</Label>
                      <Input
                        id="tagline"
                        className="text-base sm:text-sm"
                        placeholder="Artisanal Coffee & Pastries"
                        {...form.register("tagline")}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="badge_text">Badge Text</Label>
                      <Input
                        id="badge_text"
                        className="text-base sm:text-sm"
                        placeholder="Open Daily"
                        {...form.register("badge_text")}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="opening_hours">Opening Hours</Label>
                      <Input
                        id="opening_hours"
                        className="text-base sm:text-sm"
                        placeholder="Mon–Sun · 08:00 – 22:00"
                        {...form.register("opening_hours")}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label>Background Image Fit</Label>
                      <Controller
                        control={form.control}
                        name="background_position"
                        render={({ field }) => (
                          <Select value={field.value} onValueChange={field.onChange}>
                            <SelectTrigger className="min-h-[40px] text-base sm:text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="cover">Cover (Fill)</SelectItem>
                              <SelectItem value="contain">Contain (Fit)</SelectItem>
                              <SelectItem value="center">Center</SelectItem>
                              <SelectItem value="top">Top</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>Spacing Density</Label>
                      <Controller
                        control={form.control}
                        name="layout_density"
                        render={({ field }) => (
                          <Select value={field.value} onValueChange={field.onChange}>
                            <SelectTrigger className="min-h-[40px] text-base sm:text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="compact">Compact</SelectItem>
                              <SelectItem value="comfortable">Comfortable</SelectItem>
                              <SelectItem value="spacious">Spacious</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-2">
                      <div>
                        <p className="text-sm font-medium">Animations</p>
                        <p className="text-[11px] text-muted-foreground">
                          Smooth entrance motion
                        </p>
                      </div>
                      <Controller
                        control={form.control}
                        name="animations_enabled"
                        render={({ field }) => (
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        )}
                      />
                    </div>
                  </div>

                  {/* Section Visibility Toggles */}
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {(
                      [
                        ["show_logo", "Show Logo"],
                        ["show_cover", "Show Cover Banner"],
                        ["show_description", "Show Description"],
                        ["show_location", "Show City / Location"],
                        ["show_gallery", "Show Photo Gallery"],
                        ["show_contact_bar", "Show Contact Bar"],
                        ["show_save_contact", "Save Contact Button"],
                        ["show_qr_share", "Share QR Button"],
                        ["show_powered_by", "Powered By Footer"],
                      ] as const
                    ).map(([name, label]) => (
                      <div
                        key={name}
                        className="flex items-center justify-between rounded-lg border border-border bg-muted/20 px-3 py-2"
                      >
                        <span className="text-xs font-medium">{label}</span>
                        <Controller
                          control={form.control}
                          name={name}
                          render={({ field }) => (
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          )}
                        />
                      </div>
                    ))}
                  </div>

                  <Separator />

                  {/* Interactive Button Order */}
                  <div className="space-y-2.5">
                    <div>
                      <Label>Button Display Order</Label>
                      <p className="text-xs text-muted-foreground">
                        Move buttons up or down to control how they stack on mobile.
                      </p>
                    </div>
                    <div className="space-y-2">
                      {fields.map((field, idx) => {
                        const item = values.links[idx];
                        if (!item) return null;
                        const hasUrl = item.url.trim().length > 0;
                        return (
                          <div
                            key={field.id}
                            className={`flex min-w-0 items-center gap-2.5 rounded-lg border px-2.5 py-2 sm:gap-3 sm:px-3 ${
                              hasUrl
                                ? "border-border bg-card"
                                : "border-dashed border-border/70 bg-muted/10 opacity-60"
                            }`}
                          >
                            <div className="flex shrink-0 items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 sm:h-7 sm:w-7"
                                disabled={idx === 0}
                                onClick={() => swap(idx, idx - 1)}
                                aria-label="Move up"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 sm:h-7 sm:w-7"
                                disabled={idx === fields.length - 1}
                                onClick={() => swap(idx, idx + 1)}
                                aria-label="Move down"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-medium">
                                {item.label || item.link_type}
                              </p>
                              <p className="truncate font-mono text-[10px] text-muted-foreground">
                                {hasUrl ? item.url : "No URL configured yet"}
                              </p>
                            </div>
                            <Switch
                              checked={item.is_enabled}
                              onCheckedChange={(checked) =>
                                form.setValue(`links.${idx}.is_enabled`, checked, {
                                  shouldDirty: true,
                                })
                              }
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* SECTION 5: NFC & QR Configuration */}
            <TabsContent value="nfc">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Nfc className="h-5 w-5 text-primary" />
                    NFC &amp; QR Provisioning
                  </CardTitle>
                  <CardDescription>
                    Stable URL encoding for physical NFC cards and print-ready QR codes.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {mode === "create" ? (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-primary/25 bg-primary/8 p-4">
                        <p className="text-sm font-semibold text-foreground">
                          Automatic Card Provisioning on Save
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          When you click <strong>Create Business</strong>, NexTap will
                          automatically generate a unique <code className="rounded bg-background px-1 py-0.5">NXT-XXXX-XXXXXXXX</code>{" "}
                          card code, store the permanent NFC URL below, and redirect you to
                          the edit screen with downloadable PNG &amp; SVG QR files.
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <Label>Preview Stable URL</Label>
                        <Input
                          readOnly
                          value={stableUrl}
                          className="bg-muted/40 font-mono text-base sm:text-xs"
                        />
                      </div>

                      <div className="space-y-1.5 sm:max-w-xs">
                        <Label>Initial NFC Card Status</Label>
                        <Controller
                          control={form.control}
                          name="nfc_status"
                          render={({ field }) => (
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger className="min-h-[40px] text-base sm:text-sm">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {NFC_STATUSES.map((s) => (
                                  <SelectItem key={s.value} value={s.value}>
                                    {s.label} — {s.description}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
                      {/* Live QR Preview */}
                      <div className="min-w-0 space-y-3">
                        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-white p-4">
                          {!qrImgError && initialBusiness ? (
                            <img
                              src={`/api/qr/${encodeURIComponent(initialBusiness.slug)}`}
                              alt={`QR code for ${initialBusiness.business_name}`}
                              className="h-44 w-44 object-contain"
                              onError={() => setQrImgError(true)}
                            />
                          ) : (
                            <div className="flex h-44 w-44 flex-col items-center justify-center gap-2 text-center text-xs text-zinc-500">
                              <QrCode className="h-10 w-10 opacity-40" />
                              <span>QR preview unavailable</span>
                            </div>
                          )}
                        </div>
                        {initialBusiness && (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              className="min-h-[40px] w-full sm:min-h-[36px]"
                            >
                              <a
                                href={`/api/qr/${encodeURIComponent(initialBusiness.slug)}?format=png&download=1`}
                                download={`${initialBusiness.slug}-qr.png`}
                              >
                                <Download className="h-3.5 w-3.5" />
                                Download PNG
                              </a>
                            </Button>
                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              className="min-h-[40px] w-full sm:min-h-[36px]"
                            >
                              <a
                                href={`/api/qr/${encodeURIComponent(initialBusiness.slug)}?format=svg&download=1`}
                                download={`${initialBusiness.slug}-qr.svg`}
                              >
                                <Download className="h-3.5 w-3.5" />
                                Download SVG
                              </a>
                            </Button>
                          </div>
                        )}
                      </div>

                      {/* Card Details */}
                      <div className="min-w-0 space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="min-w-0 rounded-lg border border-border bg-muted/30 p-3">
                            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                              Unique Card Code
                            </p>
                            <p className="mt-1 break-all font-mono text-sm font-semibold">
                              {initialBusiness?.business_card?.card_code ??
                                "Pending generation"}
                            </p>
                          </div>

                          <div className="space-y-1.5">
                            <Label>NFC Card Status</Label>
                            <Controller
                              control={form.control}
                              name="nfc_status"
                              render={({ field }) => (
                                <Select
                                  value={field.value}
                                  onValueChange={field.onChange}
                                >
                                  <SelectTrigger className="min-h-[40px] text-base sm:text-sm">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {NFC_STATUSES.map((s) => (
                                      <SelectItem key={s.value} value={s.value}>
                                        {s.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label>Stable Public URL</Label>
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <Input
                              readOnly
                              value={stableUrl}
                              className="min-w-0 flex-1 bg-muted/40 font-mono text-base sm:text-xs"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="min-h-[40px] w-full shrink-0 sm:min-h-[36px] sm:w-auto"
                              onClick={() =>
                                void handleCopy("Public URL", stableUrl, "pub")
                              }
                            >
                              {copiedField === "pub" ? (
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              Copy
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label>NFC Chip Programming URL</Label>
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <Input
                              readOnly
                              value={stableUrl}
                              className="min-w-0 flex-1 bg-muted/40 font-mono text-base sm:text-xs"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="min-h-[40px] w-full shrink-0 sm:min-h-[36px] sm:w-auto"
                              onClick={() =>
                                void handleCopy("NFC URL", stableUrl, "nfc")
                              }
                            >
                              {copiedField === "nfc" ? (
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              Copy
                            </Button>
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            Write this exact HTTPS URL to NTAG213/215/216 cards using NFC
                            Tools. Updating links or colors never changes this URL.
                          </p>
                        </div>

                        {initialBusiness && (
                          <Button
                            asChild
                            variant="secondary"
                            size="sm"
                            className="min-h-[40px] w-full sm:min-h-[36px] sm:w-auto"
                          >
                            <a
                              href={`/${encodeURIComponent(initialBusiness.slug)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Open Public Page
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Footer Save Bar */}
          <div className="mt-6 flex flex-col-reverse gap-2.5 rounded-xl border border-border bg-card/80 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="min-h-[44px] w-full sm:min-h-[36px] sm:w-auto"
              >
                <Link href="/admin/businesses">Cancel</Link>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="min-h-[44px] w-full sm:min-h-[36px] sm:w-auto xl:hidden"
                onClick={() => setPreviewOpen(true)}
              >
                <Eye className="h-3.5 w-3.5" />
                Live Preview
              </Button>
            </div>
            <Button
              type="submit"
              size="sm"
              disabled={saving}
              className="min-h-[44px] w-full sm:min-h-[36px] sm:w-auto"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  {mode === "create" ? "Create Business" : "Save Changes"}
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Sticky Desktop Mobile Live Preview */}
        <div className="hidden xl:block xl:sticky xl:top-24 xl:self-start">
          <BusinessLivePreview data={previewData} />
        </div>
      </div>

      {/* Mobile / Tablet Live Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[380px] max-h-[90dvh] overflow-y-auto p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Eye className="h-4 w-4 text-primary" />
              Live Preview
            </DialogTitle>
            <DialogDescription className="text-xs">
              Real-time preview of your public business card page.
            </DialogDescription>
          </DialogHeader>
          <div className="pt-1">
            <BusinessLivePreview data={previewData} />
          </div>
        </DialogContent>
      </Dialog>
    </form>
  );
}
