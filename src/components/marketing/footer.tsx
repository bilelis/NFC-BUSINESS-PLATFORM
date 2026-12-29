import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandMark } from "./navbar";

export interface FooterProps {
  brandName?: string;
}

const PRODUCT_LINKS = [
  { href: "#how-it-works", label: "How It Works" },
  { href: "#features", label: "Features" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
  { href: "#contact", label: "Contact" },
] as const;

const DEMO_LINKS = [
  { href: "/demo/restaurant", label: "Restaurant Demo" },
  { href: "/demo/boutique", label: "Clothing Boutique Demo" },
  { href: "/demo/barbershop", label: "Barbershop Demo" },
  { href: "/demo/beauty-salon", label: "Beauty Salon Demo" },
] as const;

export function Footer({ brandName = "NexTap" }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="pb-safe overflow-x-clip border-t border-border/70 bg-card/40">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-8 sm:gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Summary */}
          <div className="lg:col-span-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-foreground"
            >
              <BrandMark />
              <span className="font-display text-base font-bold tracking-tight">
                {brandName}
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Smart NFC &amp; QR digital business cards that connect customers to WhatsApp, Google Reviews, social channels, and your website in one effortless tap.
            </p>
          </div>

          {/* Product */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground">
              Product
            </h3>
            <ul className="mt-4 space-y-2.5">
              {PRODUCT_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Live Demos & Portal */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5">
              {DEMO_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li className="pt-2">
                <Link
                  href="/admin/login"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground transition-colors hover:text-primary"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>
            &copy; {year} {brandName}. All rights reserved.
          </p>
          <p>Built for instant NFC &amp; QR business connections.</p>
        </div>
      </div>
    </footer>
  );
}
