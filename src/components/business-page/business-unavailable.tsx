import Link from "next/link";
import { ArrowLeft, PauseCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BusinessUnavailableProps {
  slug?: string;
}

export function BusinessUnavailable({ slug }: BusinessUnavailableProps) {
  return (
    <main className="pb-safe relative flex min-h-[100dvh] flex-col items-center justify-center overflow-x-clip bg-background px-4 py-16 text-center text-foreground sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid-bg opacity-40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 h-72 w-72 rounded-full bg-primary/15 blur-3xl"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-md flex-col items-center">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-card shadow-lg">
          <PauseCircle className="h-7 w-7 text-muted-foreground" />
        </div>

        <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Page Temporarily Unavailable
        </p>
        <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
          This digital card is currently paused
        </h1>
        <p className="mt-3 max-w-full break-words text-sm leading-relaxed text-muted-foreground">
          {slug ? (
            <>
              The page <span className="break-all font-medium text-foreground">/{slug}</span> has
              been temporarily deactivated by its administrator. Please check back later
              or contact the business directly.
            </>
          ) : (
            "This business page has been temporarily deactivated. Please check back later or contact the business directly."
          )}
        </p>

        <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Button asChild variant="default" className="min-h-[44px]">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Back to NexTap
            </Link>
          </Button>
          <Button asChild variant="outline" className="min-h-[44px]">
            <Link href="/demo/restaurant">Explore Templates</Link>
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
