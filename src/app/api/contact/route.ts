import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { checkRateLimit, getRequestClientKey } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { contactMessageSchema } from "@/lib/validations/contact";

export const dynamic = "force-dynamic";

function getHashedRateLimitKey(request: Request): string {
  const rawKey = getRequestClientKey(request);
  return createHash("sha256").update(rawKey).digest("hex");
}

export async function POST(request: Request) {
  const rate = checkRateLimit("public-contact", getHashedRateLimitKey(request), {
    limit: 5,
    windowMs: 10 * 60_000,
  });

  if (!rate.allowed) {
    const retryAfterSec = Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      {
        success: false,
        error: "Too many messages sent recently. Please try again in a few minutes.",
      },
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

  const parsed = contactMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: "Please check the form fields and try again.",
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
        error:
          "Database is not yet configured. Please configure Supabase or contact via WhatsApp.",
      },
      { status: 503 }
    );
  }

  // Do not chain .select() here: anon users intentionally have INSERT-only RLS
  // on contact_messages and cannot SELECT submitted rows back.
  const { error } = await supabase.from("contact_messages").insert({
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone,
    business_type: parsed.data.business_type,
    message: parsed.data.message,
  });

  if (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Unable to send your message right now. Please try again shortly.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      data: {
        message: "Thank you! We received your message and will reply soon.",
      },
    },
    {
      status: 201,
      headers: {
        "X-RateLimit-Remaining": String(rate.remaining),
      },
    }
  );
}
