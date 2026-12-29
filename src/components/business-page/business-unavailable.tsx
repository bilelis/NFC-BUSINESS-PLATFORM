import Link from "next/link";
import { ArrowLeft, PauseCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BusinessUnavailableProps {
  slug?: string;
}

export function BusinessUnavailable({ slug }: BusinessUnavailableProps) {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-6 py-16 text-center text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid-bg opacity-40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 h-72 w-72 rounded-full bg-primary/15 blur-3xl"
      />

      <div className="relative z-10 mx-auto flex max-w-md flex-col items-center">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-card shadow-lg">
          <PauseCircle className="h-7 w-7 text-muted-foreground" />
        </div>

        <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Page Temporarily Unavailable
        </p>
        <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
          This digital card is currently paused
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {slug ? (
            <>
              The page <span className="font-medium text-foreground">/{slug}</span> has
              been temporarily deactivated by its administrator. Please check back later
              or contact the business directly.
            </>
          ) : (
            "This business page has been temporarily deactivated. Please check back later or contact the business directly."
          )}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="default">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Back to NexTap
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/demo/restaurant">View Live Demo</Link>
          </Button>
        </div>

        <p className="mt-12 text-xs text-muted-foreground/70">
          Powered by{" "}
          <Link href="/" className="font-medium text-muted-foreground hover:text-foreground">
            NexTap
          </Link>
        </p>
      </div>
    </main>
  );
}
