"use client";

import * as React from "react";
import { Check, Copy, Download, QrCode, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface ShareQrModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  businessName: string;
  slug: string;
  publicUrl: string;
  demoMode?: boolean;
  accentColor?: string;
}

export function ShareQrModal({
  open,
  onOpenChange,
  businessName,
  slug,
  publicUrl,
  demoMode = false,
  accentColor = "#6366F1",
}: ShareQrModalProps) {
  const [copied, setCopied] = React.useState(false);
  const [demoQrDataUrl, setDemoQrDataUrl] = React.useState<string | null>(null);
  const [demoQrSvg, setDemoQrSvg] = React.useState<string | null>(null);
  const [qrFailed, setQrFailed] = React.useState(false);

  const safeSlug = encodeURIComponent(slug.trim().toLowerCase());
  const apiPngUrl = `/api/qr/${safeSlug}?format=png`;
  const apiPngDownloadUrl = `/api/qr/${safeSlug}?format=png&download=1`;
  const apiSvgDownloadUrl = `/api/qr/${safeSlug}?format=svg&download=1`;

  React.useEffect(() => {
    if (!open || !demoMode) return;
    let active = true;
    setQrFailed(false);

    import("qrcode")
      .then(async (QRCode) => {
        const [dataUrl, svgString] = await Promise.all([
          QRCode.toDataURL(publicUrl, {
            width: 512,
            margin: 2,
            errorCorrectionLevel: "M",
            color: { dark: "#0A0A0B", light: "#FFFFFF" },
          }),
          QRCode.toString(publicUrl, {
            type: "svg",
            margin: 2,
            errorCorrectionLevel: "M",
            color: { dark: "#0A0A0B", light: "#FFFFFF" },
          }),
        ]);
        if (active) {
          setDemoQrDataUrl(dataUrl);
          setDemoQrSvg(svgString);
        }
      })
      .catch(() => {
        if (active) setQrFailed(true);
      });

    return () => {
      active = false;
    };
  }, [open, demoMode, publicUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      toast.success("Link copied to clipboard");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy link");
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === "undefined" || !("share" in navigator)) {
      await handleCopy();
      return;
    }
    try {
      await navigator.share({
        title: businessName,
        text: `Connect with ${businessName}`,
        url: publicUrl,
      });
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        await handleCopy();
      }
    }
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  };

  const handleDownloadDemoPng = () => {
    if (!demoQrDataUrl) return;
    const link = document.createElement("a");
    link.href = demoQrDataUrl;
    link.download = `${slug}-qr.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDownloadDemoSvg = () => {
    if (!demoQrSvg) return;
    const blob = new Blob([demoQrSvg], { type: "image/svg+xml;charset=utf-8" });
    downloadBlob(blob, `${slug}-qr.svg`);
  };

  const previewSrc = demoMode ? demoQrDataUrl : apiPngUrl;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border-border/80 p-5 sm:max-w-sm sm:p-6">
        <DialogHeader className="items-center text-center sm:text-center">
          <div
            className="mb-1 flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
            style={{ backgroundColor: accentColor }}
          >
            <QrCode className="h-5 w-5" />
          </div>
          <DialogTitle className="max-w-full break-words text-lg font-semibold tracking-tight">
            Share {businessName}
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Scan this QR code or copy the direct link to open this page anytime.
          </DialogDescription>
        </DialogHeader>

        <div className="my-2 flex flex-col items-center gap-4">
          <div className="flex h-44 w-44 items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-white p-3 shadow-inner sm:h-52 sm:w-52">
            {previewSrc && !qrFailed ? (
              <img
                src={previewSrc}
                alt={`QR code for ${businessName}`}
                className="h-full w-full object-contain"
                onError={() => setQrFailed(true)}
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-center text-xs text-zinc-500">
                <QrCode className="h-8 w-8 opacity-40" />
                <span>{qrFailed ? "QR preview unavailable" : "Generating QR…"}</span>
              </div>
            )}
          </div>

          <div className="flex w-full items-center gap-2 rounded-xl border border-border bg-muted/50 py-1.5 pl-3 pr-1.5">
            <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
              {publicUrl}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0"
              onClick={handleCopy}
              aria-label="Copy link"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {demoMode ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="min-h-[44px]"
                onClick={handleDownloadDemoPng}
                disabled={!demoQrDataUrl}
              >
                <Download className="h-4 w-4" />
                PNG
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-[44px]"
                onClick={handleDownloadDemoSvg}
                disabled={!demoQrSvg}
              >
                <Download className="h-4 w-4" />
                SVG
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="outline" className="min-h-[44px]" asChild>
                <a href={apiPngDownloadUrl} download={`${slug}-qr.png`}>
                  <Download className="h-4 w-4" />
                  PNG
                </a>
              </Button>
              <Button type="button" variant="outline" className="min-h-[44px]" asChild>
                <a href={apiSvgDownloadUrl} download={`${slug}-qr.svg`}>
                  <Download className="h-4 w-4" />
                  SVG
                </a>
              </Button>
            </>
          )}
        </div>

        <div className="flex gap-2.5">
          <Button
            type="button"
            className="min-h-[44px] flex-1 text-white"
            style={{ backgroundColor: accentColor }}
            onClick={handleCopy}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Link
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="h-11 w-11 min-h-[44px] min-w-[44px] shrink-0"
            onClick={handleNativeShare}
            aria-label="Share page"
          >
            <Share2 className="h-4 w-4" />
          </Button>
        </div>

        {demoMode && (
          <p className="text-center text-[11px] text-muted-foreground">
            Interactive demo preview · QR points to this demo URL
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
