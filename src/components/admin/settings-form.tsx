"use client";

import * as React from "react";
import { Loader2, Plus, Save, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { PricingPlan, SiteSettings } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";

interface SettingsFormProps {
  initialSettings: SiteSettings | null;
}

const DEFAULT_PLANS: PricingPlan[] = [
  {
    id: "starter",
    name: "Starter",
    price: null,
    price_label: "Coming Soon",
    currency: "MAD",
    billing_period: "one-time",
    description: "Ideal for solo shops getting started with NFC & QR.",
    features: [
      "1 NFC Card + Print-Ready QR",
      "Custom branded digital business page",
      "WhatsApp & Google Reviews links",
    ],
    highlighted: false,
    cta_label: "Contact Us",
  },
  {
    id: "business",
    name: "Business",
    price: null,
    price_label: "Custom",
    currency: "MAD",
    billing_period: "one-time",
    description: "Our most popular package for growing local businesses.",
    features: [
      "Multiple NFC Cards & Table Stands",
      "Full branding & custom template",
      "Click & scan analytics summary",
    ],
    highlighted: true,
    cta_label: "Get Started",
  },
  {
    id: "premium",
    name: "Premium",
    price: null,
    price_label: "Contact Us",
    currency: "MAD",
    billing_period: "monthly",
    description: "Multi-location support and priority setup.",
    features: [
      "Unlimited link updates & concierge setup",
      "Multi-branch NFC & QR provisioning",
      "Priority WhatsApp support",
    ],
    highlighted: false,
    cta_label: "Talk to Sales",
  },
];

export function SettingsForm({ initialSettings }: SettingsFormProps) {
  const [brandName, setBrandName] = React.useState(
    initialSettings?.brand_name ?? "NexTap"
  );
  const [contactEmail, setContactEmail] = React.useState(
    initialSettings?.contact_email ?? ""
  );
  const [contactWhatsapp, setContactWhatsapp] = React.useState(
    initialSettings?.contact_whatsapp ?? ""
  );
  const [plans, setPlans] = React.useState<PricingPlan[]>(
    initialSettings?.pricing_plans && initialSettings.pricing_plans.length > 0
      ? initialSettings.pricing_plans
      : DEFAULT_PLANS
  );
  const [saving, setSaving] = React.useState(false);

  function updatePlan<K extends keyof PricingPlan>(
    index: number,
    key: K,
    value: PricingPlan[K]
  ) {
    setPlans((prev) =>
      prev.map((plan, idx) => (idx === index ? { ...plan, [key]: value } : plan))
    );
  }

  function addPlan() {
    setPlans((prev) => [
      ...prev,
      {
        id: `plan-${Date.now()}`,
        name: "New Plan",
        price: null,
        price_label: "Custom",
        currency: "MAD",
        billing_period: "one-time",
        description: "",
        features: ["Feature item"],
        highlighted: false,
        cta_label: "Contact Us",
      },
    ]);
  }

  function removePlan(index: number) {
    setPlans((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_settings",
          settings: {
            brand_name: brandName.trim(),
            contact_email: contactEmail.trim() || null,
            contact_whatsapp: contactWhatsapp.trim() || null,
            pricing_plans: plans.map((plan) => ({
              ...plan,
              id: plan.id.trim() || `plan-${Date.now()}`,
              name: plan.name.trim(),
              price_label: plan.price_label.trim() || "Custom",
              features: plan.features
                .map((f) => f.trim())
                .filter((f) => f.length > 0),
            })),
          },
        }),
      });

      const payload = (await response.json()) as {
        success: boolean;
        error?: string;
      };

      if (!response.ok || !payload.success) {
        throw new Error(payload.error ?? "Failed to save settings.");
      }

      toast.success("Site settings saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Brand &amp; Contact Information</CardTitle>
          <CardDescription>
            Global brand settings reflected across the marketing landing page.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="brand_name">Brand Name</Label>
            <Input
              id="brand_name"
              className="text-base sm:text-sm"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              required
            />
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="contact_email">Contact Email</Label>
            <Input
              id="contact_email"
              type="email"
              className="text-base sm:text-sm"
              placeholder="hello@nextap.ma"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
            />
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="contact_whatsapp">Contact WhatsApp</Label>
            <Input
              id="contact_whatsapp"
              className="text-base sm:text-sm"
              placeholder="+212600000000"
              value={contactWhatsapp}
              onChange={(e) => setContactWhatsapp(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <CardTitle>Pricing Plans</CardTitle>
            <CardDescription>
              Leave price empty for &quot;Coming Soon&quot; or &quot;Custom&quot; label-only plans.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-[40px] w-full shrink-0 sm:min-h-[36px] sm:w-auto"
            onClick={addPlan}
            disabled={plans.length >= 6}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Plan
          </Button>
        </CardHeader>
        <CardContent className="space-y-5">
          {plans.map((plan, index) => (
            <div
              key={plan.id}
              className="rounded-xl border border-border bg-muted/20 p-4 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">
                    {plan.name || `Plan ${index + 1}`}
                  </span>
                  {plan.highlighted && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
                      <Star className="h-2.5 w-2.5" />
                      Highlighted
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Highlight</span>
                    <Switch
                      checked={Boolean(plan.highlighted)}
                      onCheckedChange={(checked) =>
                        updatePlan(index, "highlighted", checked)
                      }
                    />
                  </label>
                  {plans.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => removePlan(index)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="min-w-0 space-y-1">
                  <Label className="text-xs">Plan Name</Label>
                  <Input
                    className="text-base sm:text-sm"
                    value={plan.name}
                    onChange={(e) => updatePlan(index, "name", e.target.value)}
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <Label className="text-xs">Numeric Price (nullable)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    className="text-base sm:text-sm"
                    placeholder="Leave empty for label"
                    value={plan.price ?? ""}
                    onChange={(e) =>
                      updatePlan(
                        index,
                        "price",
                        e.target.value === "" ? null : Number(e.target.value)
                      )
                    }
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <Label className="text-xs">Price Label</Label>
                  <Input
                    className="text-base sm:text-sm"
                    placeholder="e.g. Coming Soon"
                    value={plan.price_label}
                    onChange={(e) =>
                      updatePlan(index, "price_label", e.target.value)
                    }
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <Label className="text-xs">Currency</Label>
                  <Input
                    className="text-base sm:text-sm"
                    placeholder="MAD / USD / EUR"
                    value={plan.currency ?? ""}
                    onChange={(e) =>
                      updatePlan(index, "currency", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="min-w-0 space-y-1">
                  <Label className="text-xs">Billing Period</Label>
                  <Input
                    className="text-base sm:text-sm"
                    placeholder="one-time / monthly / yearly"
                    value={plan.billing_period ?? ""}
                    onChange={(e) =>
                      updatePlan(index, "billing_period", e.target.value)
                    }
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <Label className="text-xs">CTA Label</Label>
                  <Input
                    className="text-base sm:text-sm"
                    placeholder="Get Started"
                    value={plan.cta_label ?? ""}
                    onChange={(e) =>
                      updatePlan(index, "cta_label", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="min-w-0 space-y-1">
                <Label className="text-xs">Description</Label>
                <Input
                  className="text-base sm:text-sm"
                  placeholder="Short description of this plan"
                  value={plan.description ?? ""}
                  onChange={(e) =>
                    updatePlan(index, "description", e.target.value)
                  }
                />
              </div>

              <div className="min-w-0 space-y-1">
                <Label className="text-xs">Features (one per line)</Label>
                <Textarea
                  rows={3}
                  className="text-base sm:text-sm"
                  value={plan.features.join("\n")}
                  onChange={(e) =>
                    updatePlan(index, "features", e.target.value.split("\n"))
                  }
                />
              </div>
            </div>
          ))}

          <Separator />

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={saving}
              className="min-h-[44px] w-full sm:min-h-[40px] sm:w-auto"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Settings...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Settings
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
