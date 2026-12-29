"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQ_ITEMS = [
  {
    value: "how-nfc-works",
    question: "How do NFC smart cards work?",
    answer:
      "Each physical card or counter stand contains a tiny, battery-free NFC chip encoded with your business page's unique URL. When a customer taps the top of their smartphone near the card, their phone automatically displays a notification that opens your digital page straight in the browser — zero app required.",
  },
  {
    value: "qr-fallback",
    question: "What if a customer's phone doesn't support NFC?",
    answer:
      "Every NexTap business card is paired with a unique, high-contrast QR code pointing to the exact same digital page. Customers can simply scan the QR code with their standard camera app for the same instant experience.",
  },
  {
    value: "compatibility",
    question: "Does it work on both iPhone and Android?",
    answer:
      "Yes. Modern iPhones (iPhone XS and newer) and almost all Android smartphones read NFC tags natively out of the box, with no special apps or accounts required. Older phones can use the printed QR code fallback seamlessly.",
  },
  {
    value: "customization",
    question: "Can I customize the branding and layout of my business page?",
    answer:
      "Yes. You can pick from curated industry templates (Modern, Minimal, Luxury, Restaurant, Retail, Professional), upload your logo and cover banner, choose brand colors, select typography and button styles, and arrange your action buttons in the exact order that serves your customers.",
  },
  {
    value: "updating-links",
    question: "Can I update my links without rewriting NFC cards or reprinting QR codes?",
    answer:
      "Yes. Your physical NFC card and printed QR code point to your permanent NexTap URL. Whenever you change your WhatsApp number, menu link, Instagram handle, opening hours, or Google Review URL, your updates go live immediately — no card replacement or reprinting needed.",
  },
  {
    value: "privacy-and-reviews",
    question: "How do analytics privacy and Google Reviews policies work?",
    answer:
      "Analytics track only aggregate interaction events such as page views, QR scans, NFC taps, and link clicks — we do not sell visitor data or build intrusive personal profiles. For Google Reviews, your card links straight to your public review form so all feedback stays genuine and policy-compliant. Any optional future loyalty features remain completely separate from Google Reviews.",
  },
  {
    value: "hosting-and-domain",
    question: "Where is my page hosted, and can I use a custom domain?",
    answer:
      "Your digital business pages are hosted on fast, secure HTTPS cloud infrastructure designed for instant mobile loading. Custom domain mapping is available for businesses that want their smart cards to point to their own branded domain.",
  },
] as const;

export function FaqSection() {
  return (
    <section
      id="faq"
      className="scroll-mt-16 overflow-x-clip border-b border-border/60 py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            FAQ
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            Clear answers about NFC hardware, QR fallbacks, customization, and privacy.
          </p>
        </div>

        <div className="mt-10 rounded-2xl border border-border bg-card px-4 py-1 shadow-xs sm:mt-12 sm:px-8 sm:py-2">
          <Accordion type="single" collapsible className="w-full">
            {FAQ_ITEMS.map((item) => (
              <AccordionItem key={item.value} value={item.value}>
                <AccordionTrigger className="min-h-[48px] py-4 text-left text-sm font-semibold text-foreground sm:text-base">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
