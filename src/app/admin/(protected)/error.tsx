"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, LayoutDashboard, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin error boundary caught an error", error.digest ?? "unknown");
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-destructive/20 bg-destructive/10 text-destructive">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>

        <h1 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Couldn&apos;t load this admin view
        </h1>

        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
          Something unexpected happened while rendering this section. Retry the
          request or return to your overview dashboard.
        </p>

        {error.digest ? (
          <p className="mt-4 inline-flex items-center rounded-full border border-border bg-muted/60 px-3 py-1 font-mono text-xs text-muted-foreground">
            Reference: {error.digest}
          </p>
        ) : null}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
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
            <Link href="/admin">
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Back to Overview
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
