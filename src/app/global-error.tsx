"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error boundary caught an error", error.digest ?? "unknown");
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "1.5rem",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          backgroundColor: "#070709",
          color: "#fafafa",
          overflowX: "clip",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: "28rem",
            borderRadius: "1rem",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            backgroundColor: "#0f0f13",
            padding: "2rem 1.5rem",
            textAlign: "center",
            boxShadow: "0 20px 50px rgba(0, 0, 0, 0.5)",
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: "3.5rem",
              height: "3.5rem",
              borderRadius: "1rem",
              margin: "0 auto 1.25rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "rgba(248, 113, 113, 0.12)",
              border: "1px solid rgba(248, 113, 113, 0.25)",
              color: "#f87171",
              fontSize: "1.5rem",
              fontWeight: 700,
            }}
          >
            !
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: "1.5rem",
              lineHeight: 1.25,
              fontWeight: 700,
              letterSpacing: "-0.02em",
            }}
          >
            Application error
          </h1>

          <p
            style={{
              margin: "0.75rem 0 0",
              fontSize: "0.9375rem",
              lineHeight: 1.6,
              color: "#a1a1aa",
            }}
          >
            An unexpected error interrupted the page. Reload to get back up and
            running.
          </p>

          {error.digest ? (
            <p
              style={{
                margin: "1rem auto 0",
                display: "inline-block",
                padding: "0.25rem 0.75rem",
                borderRadius: "9999px",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                backgroundColor: "#18181d",
                fontSize: "0.75rem",
                color: "#a1a1aa",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              }}
            >
              Reference: {error.digest}
            </p>
          ) : null}

          <div
            style={{
              marginTop: "1.75rem",
              display: "flex",
              flexWrap: "wrap",
              gap: "0.75rem",
              justifyContent: "center",
            }}
          >
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                minHeight: "44px",
                padding: "0 1.25rem",
                borderRadius: "0.5rem",
                border: "none",
                backgroundColor: "#6366f1",
                color: "#ffffff",
                fontSize: "0.875rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Reload Page
            </button>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                minHeight: "44px",
                padding: "0 1.25rem",
                borderRadius: "0.5rem",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                backgroundColor: "transparent",
                color: "#fafafa",
                fontSize: "0.875rem",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Try Again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
