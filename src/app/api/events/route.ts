import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { checkRateLimit, getRequestClientKey } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { trackEventSchema } from "@/lib/validations/event";

export const dynamic = "force-dynamic";

function getHashedRateLimitKey(request: Request): string {
  const rawKey = getRequestClientKey(request);
  return createHash("sha256").update(rawKey).digest("hex");
}

export async function POST(request: Request) {
  const rate = checkRateLimit("public-events", getHashedRateLimitKey(request), {
    limit: 60,
    windowMs: 60_000,
  });

  if (!rate.allowed) {
    const retryAfterSec = Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      { success: false, error: "Too many requests. Please slow down." },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSec),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = trackEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: "Validation failed.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      {
        success: false,
        error: "Database is not yet configured.",
      },
      { status: 503 }
    );
  }

  // Strictly insert anonymous aggregate analytics only — zero visitor PII.
  const { error } = await supabase.from("page_events").insert({
    business_id: parsed.data.business_id,
    event_type: parsed.data.event_type,
    link_type: parsed.data.link_type,
  });

  if (error) {
    if (error.code === "42501" || error.code === "23503") {
      return NextResponse.json(
        { success: false, error: "Business not found or inactive." },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { success: false, error: "Unable to record event." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { success: true, data: { recorded: true } },
    {
      status: 201,
      headers: {
        "X-RateLimit-Remaining": String(rate.remaining),
      },
    }
  );
}
