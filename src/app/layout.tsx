import type { Metadata, Viewport } from "next";
import {
  Inter,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { getSiteName, getSiteUrl } from "@/lib/env";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const siteName = getSiteName();
const siteUrl = getSiteUrl();

function getSafeMetadataBase(url: string): URL {
  try {
    return new URL(url);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: getSafeMetadataBase(siteUrl),
  title: {
    default: `${siteName} — NFC & QR Digital Business Cards for Modern Businesses`,
    template: `%s | ${siteName}`,
  },
  description:
    "Turn every tap and scan into a lasting customer connection. Launch branded NFC & QR digital business pages for restaurants, boutiques, salons, and local businesses.",
  applicationName: siteName,
  keywords: [
    "NFC business card",
    "QR digital business card",
    "smart review card",
    "local business landing page",
    "digital card SaaS",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName,
    title: `${siteName} — NFC & QR Digital Business Cards`,
    description:
      "Branded digital business pages powered by NFC tap cards and instant QR codes. Update links anytime without reprinting.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteName} — NFC & QR Digital Business Cards`,
    description:
      "Turn every tap and scan into a customer connection. Manage all business pages from one clean dashboard.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#070709" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakarta.variable} ${playfair.variable} ${spaceGrotesk.variable}`}
    >
      <body className="min-h-screen overflow-x-clip bg-background font-sans text-foreground antialiased selection:bg-primary/25 selection:text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster
            position="top-center"
            richColors
            closeButton
            toastOptions={{
              className: "font-sans",
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
