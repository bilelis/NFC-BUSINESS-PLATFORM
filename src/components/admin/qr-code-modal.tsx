"use client";

import * as React from "react";
import { Check, Copy, Download, ExternalLink, Nfc, QrCode } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getPublicBusinessUrl } from "@/lib/utils";
import type { BusinessWithRelations } from "@/types";

interface QrCodeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  business: BusinessWithRelations | null;
  siteUrl?: string;
}

const NFC_STATUS_VARIANT = {
  ready: "secondary",
  programmed: "default",
  active: "success",
  disabled: "destructive",
} as const;

export function QrCodeModal({
  open,
  onOpenChange,
  business,
  siteUrl,
}: QrCodeModalProps) {
  const [copiedField, setCopiedField] = React.useState<string | null>(null);
  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setImgError(false);
  }, [business?.slug, open]);

  if (!business) return null;

  const publicUrl =
    business.business_card?.public_url ||
    getPublicBusinessUrl(business.slug, { siteUrl });
  const nfcUrl = publicUrl;
  const qrSrc = `/api/qr/${encodeURIComponent(business.slug)}`;
  const qrPngDownload = `${qrSrc}?format=png&download=1`;
  const qrSvgDownload = `${qrSrc}?format=svg&download=1`;
  const cardCode = business.business_card?.card_code ?? "Not generated";
  const nfcStatus = business.business_card?.nfc_status ?? "ready";

  async function handleCopy(label: string, value: string, field: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      toast.success(`${label} copied to clipboard.`);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-primary" />
            QR &amp; NFC Provisioning
          </DialogTitle>
          <DialogDescription>
            {business.business_name} — scan to test or download print-ready files.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-white p-5">
            {!imgError ? (
              <img
                src={qrSrc}
                alt={`QR code for ${business.business_name}`}
                className="h-48 w-48 object-contain"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="flex h-48 w-48 flex-col items-center justify-center gap-2 text-center text-xs text-zinc-500">
                <QrCode className="h-10 w-10 opacity-40" />
                <span>QR endpoint unavailable right now.</span>
                <span className="font-mono text-[10px]">{qrSrc}</span>
              </div>
            )}
            <p className="mt-3 text-center text-[11px] font-medium text-zinc-600">
              /{business.slug}
            </p>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <Nfc className="h-4 w-4 text-primary" />
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Card Code
                </p>
                <p className="font-mono text-xs font-semibold">{cardCode}</p>
              </div>
            </div>
            <Badge variant={NFC_STATUS_VARIANT[nfcStatus]} className="capitalize">
              {nfcStatus}
            </Badge>
          </div>

          <div className="space-y-2">
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">
                Public &amp; NFC Programming URL
              </p>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={nfcUrl}
                  className="h-9 flex-1 truncate rounded-lg border border-input bg-muted/40 px-3 font-mono text-xs text-foreground"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopy("NFC URL", nfcUrl, "nfc")}
                >
                  {copiedField === "nfc" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Copy
                </Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button asChild variant="outline" size="sm">
              <a href={qrPngDownload} download={`${business.slug}-qr.png`}>
                <Download className="h-3.5 w-3.5" />
                Download PNG
              </a>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href={qrSvgDownload} download={`${business.slug}-qr.svg`}>
                <Download className="h-3.5 w-3.5" />
                Download SVG
              </a>
            </Button>
          </div>

          <Button asChild className="w-full" size="sm">
            <a
              href={`/${encodeURIComponent(business.slug)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open Public Page
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
