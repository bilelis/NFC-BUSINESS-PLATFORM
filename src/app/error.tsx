"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log minimal diagnostic identifier without exposing internals to the UI.
    console.error("Route error boundary caught an error", error.digest ?? "unknown");
  }, [error]);

  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-x-clip bg-background px-4 py-16 text-foreground sm:px-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 grid-bg opacity-40"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-destructive/10 blur-[120px]"
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card/95 p-6 text-center shadow-xl backdrop-blur-sm sm:p-8">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-destructive/20 bg-destructive/10 text-destructive">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </div>

        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Something went wrong
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          We couldn&apos;t load this page right now. Please try again, or head
          back to the home page.
        </p>

        {error.digest ? (
          <p className="mt-4 inline-flex items-center rounded-full border border-border bg-muted/60 px-3 py-1 font-mono text-xs text-muted-foreground">
            Reference: {error.digest}
          </p>
        ) : null}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button
            type="button"
            onClick={() => reset()}
            className="min-h-[44px] w-full sm:w-auto"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try Again
          </Button>
          <Button
            asChild
            variant="outline"
            className="min-h-[44px] w-full sm:w-auto"
          >
            <Link href="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Home
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
