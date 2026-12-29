"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  MessageCircle,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BUSINESS_CATEGORIES } from "@/lib/constants";
import {
  contactMessageSchema,
  type ContactMessageInput,
} from "@/lib/validations/contact";
import { buildWhatsAppUrl } from "@/lib/utils";

export interface ContactSectionProps {
  brandName?: string;
  contactEmail?: string | null;
  contactWhatsapp?: string | null;
}

type SubmitBanner =
  | { kind: "success"; message: string }
  | { kind: "error"; message: string }
  | null;

export function ContactSection({
  brandName = "NexTap",
  contactEmail = null,
  contactWhatsapp = null,
}: ContactSectionProps) {
  const [banner, setBanner] = React.useState<SubmitBanner>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const whatsappHref = contactWhatsapp
    ? buildWhatsAppUrl(
        contactWhatsapp,
        `Hello ${brandName}, I'd like to request a quote for smart NFC business cards.`
      )
    : "";

  const form = useForm<
    ContactMessageInput,
    unknown,
    ContactMessageInput
  >({
    resolver: zodResolver(contactMessageSchema) as never,
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      business_type: "",
      message: "",
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = form;

  const businessTypeValue = watch("business_type") ?? "";

  async function onSubmit(values: ContactMessageInput) {
    setBanner(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await response.json().catch(() => null)) as {
        success?: boolean;
        error?: string;
        details?: Record<string, string[] | undefined>;
      } | null;

      if (!response.ok || !payload?.success) {
        let errorMessage =
          payload?.error ||
          "We could not send your message right now. Please try again.";

        if (response.status === 503) {
          errorMessage =
            payload?.error ||
            "Contact form storage is not connected yet. Configure Supabase environment variables to enable message submissions.";
        } else if (response.status === 429) {
          errorMessage =
            payload?.error ||
            "Too many requests. Please wait a moment before trying again.";
        }

        setBanner({ kind: "error", message: errorMessage });
        toast.error(errorMessage);
        return;
      }

      const successMessage =
        "Your message has been received. We will review your details and follow up shortly.";
      setBanner({ kind: "success", message: successMessage });
      toast.success("Message sent successfully");
      reset({
        name: "",
        email: "",
        phone: "",
        business_type: "",
        message: "",
      });
    } catch {
      const fallbackError =
        "Network error while sending your message. Please check your connection and try again.";
      setBanner({ kind: "error", message: fallbackError });
      toast.error(fallbackError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      id="contact"
      className="scroll-mt-16 overflow-x-clip py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Info Column */}
          <div className="flex min-w-0 flex-col justify-between lg:col-span-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                Contact &amp; Orders
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Ready to get your smart card?
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                Tell us about your business type, card quantity, and branding goals. We&apos;ll reply with tailored options and setup steps.
              </p>

              {/* Direct Contact Cards */}
              <div className="mt-8 space-y-3">
                {/* WhatsApp */}
                <div className="flex items-start gap-3.5 rounded-2xl border border-border bg-card p-4 shadow-xs">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">
                      Direct WhatsApp
                    </p>
                    {whatsappHref ? (
                      <>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {contactWhatsapp}
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          className="mt-3 min-h-[44px] w-full sm:min-h-[36px] sm:w-auto"
                        >
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Chat on WhatsApp
                          </a>
                        </Button>
                      </>
                    ) : (
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        Configurable in Admin Settings once your business WhatsApp number is connected.
                      </p>
                    )}
                  </div>
                </div>

                {/* Email */}
                <div className="flex items-start gap-3.5 rounded-2xl border border-border bg-card p-4 shadow-xs">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                    <Mail className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">
                      Email
                    </p>
                    {contactEmail ? (
                      <a
                        href={`mailto:${contactEmail}`}
                        className="mt-0.5 block break-all text-xs text-primary hover:underline"
                      >
                        {contactEmail}
                      </a>
                    ) : (
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        Configurable in Admin Settings once your contact email is added.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 flex items-start gap-2.5 rounded-xl border border-border/70 bg-muted/40 p-3.5 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p>
                Submissions are stored securely in the {brandName} admin inbox and are used solely to respond to your inquiry.
              </p>
            </div>
          </div>

          {/* Right Contact Form */}
          <div className="min-w-0 lg:col-span-7">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8">
              <h3 className="font-display text-lg font-semibold text-foreground">
                Request a quote or ask a question
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Share a few details about your business and preferred setup.
              </p>

              {banner && (
                <div
                  role={banner.kind === "error" ? "alert" : "status"}
                  className={
                    banner.kind === "success"
                      ? "mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300"
                      : "mt-5 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                  }
                >
                  {banner.kind === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>{banner.message}</span>
                </div>
              )}

              <form
                onSubmit={handleSubmit(onSubmit)}
                className="mt-6 space-y-5"
                noValidate
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="contact-name">
                      Full name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="contact-name"
                      placeholder="Your name"
                      autoComplete="name"
                      className="h-11 text-base sm:h-10 sm:text-sm"
                      aria-invalid={Boolean(errors.name)}
                      {...register("name")}
                    />
                    {errors.name && (
                      <p className="text-xs text-destructive">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="contact-email">
                      Email address <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="contact-email"
                      type="email"
                      placeholder="you@business.com"
                      autoComplete="email"
                      className="h-11 text-base sm:h-10 sm:text-sm"
                      aria-invalid={Boolean(errors.email)}
                      {...register("email")}
                    />
                    {errors.email && (
                      <p className="text-xs text-destructive">
                        {errors.email.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="contact-phone">Phone / WhatsApp</Label>
                    <Input
                      id="contact-phone"
                      type="tel"
                      placeholder="+212 600 000 000"
                      autoComplete="tel"
                      className="h-11 text-base sm:h-10 sm:text-sm"
                      aria-invalid={Boolean(errors.phone)}
                      {...register("phone")}
                    />
                    {errors.phone && (
                      <p className="text-xs text-destructive">
                        {errors.phone.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="contact-business-type">Business type</Label>
                    <Select
                      value={businessTypeValue || undefined}
                      onValueChange={(value) =>
                        setValue("business_type", value, {
                          shouldValidate: true,
                        })
                      }
                    >
                      <SelectTrigger
                        id="contact-business-type"
                        className="h-11 text-base sm:h-10 sm:text-sm"
                      >
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {BUSINESS_CATEGORIES.map((category) => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.business_type && (
                      <p className="text-xs text-destructive">
                        {errors.business_type.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contact-message">
                    Message <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    id="contact-message"
                    rows={4}
                    placeholder="How many smart cards do you need, and which links or features matter most for your business?"
                    className="text-base sm:text-sm"
                    aria-invalid={Boolean(errors.message)}
                    {...register("message")}
                  />
                  {errors.message && (
                    <p className="text-xs text-destructive">
                      {errors.message.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting}
                  className="min-h-[44px] w-full sm:w-auto"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Send Request
                    </>
                  )}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
