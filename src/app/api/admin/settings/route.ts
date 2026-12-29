import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/supabase/admin";
import { siteSettingsSchema } from "@/lib/validations/settings";
import { updateContactMessageStatusSchema } from "@/lib/validations/contact";

const patchSettingsBodySchema = z.union([
  z.object({
    action: z.literal("update_settings"),
    settings: siteSettingsSchema,
  }),
  z.object({
    action: z.literal("update_message_status"),
    id: z.string().uuid("Invalid message ID."),
    status: updateContactMessageStatusSchema.shape.status,
  }),
  z.object({
    action: z.literal("delete_message"),
    id: z.string().uuid("Invalid message ID."),
  }),
]);

export async function GET() {
  const auth = await requireSuperAdmin();
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  try {
    const [settingsRes, messagesRes] = await Promise.all([
      auth.supabase
        .from("site_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle(),
      auth.supabase
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    if (settingsRes.error) {
      return NextResponse.json(
        { success: false, error: settingsRes.error.message },
        { status: 500 }
      );
    }

    if (messagesRes.error) {
      return NextResponse.json(
        { success: false, error: messagesRes.error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        settings: settingsRes.data,
        messages: messagesRes.data ?? [],
      },
    });
  } catch (err) {
    console.error("[GET /api/admin/settings]", err);
    return NextResponse.json(
      { success: false, error: "Failed to load settings." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = patchSettingsBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid request payload.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const payload = parsed.data;

    if (payload.action === "update_settings") {
      const { data, error } = await auth.supabase
        .from("site_settings")
        .upsert(
          {
            id: 1,
            brand_name: payload.settings.brand_name,
            contact_email: payload.settings.contact_email ?? null,
            contact_whatsapp: payload.settings.contact_whatsapp ?? null,
            pricing_plans: payload.settings.pricing_plans,
          },
          { onConflict: "id" }
        )
        .select("*")
        .single();

      if (error) {
        return NextResponse.json(
          { success: false, error: error.message },
          { status: 500 }
        );
      }

      return NextResponse.json({ success: true, data: { settings: data } });
    }

    if (payload.action === "update_message_status") {
      const { data, error } = await auth.supabase
        .from("contact_messages")
        .update({ status: payload.status })
        .eq("id", payload.id)
        .select("*")
        .maybeSingle();

      if (error) {
        return NextResponse.json(
          { success: false, error: error.message },
          { status: 500 }
        );
      }

      if (!data) {
        return NextResponse.json(
          { success: false, error: "Message not found." },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, data: { message: data } });
    }

    if (payload.action === "delete_message") {
      const { data, error } = await auth.supabase
        .from("contact_messages")
        .delete()
        .eq("id", payload.id)
        .select("id")
        .maybeSingle();

      if (error) {
        return NextResponse.json(
          { success: false, error: error.message },
          { status: 500 }
        );
      }

      if (!data) {
        return NextResponse.json(
          { success: false, error: "Message not found." },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, data: { id: data.id } });
    }

    return NextResponse.json(
      { success: false, error: "Unsupported action." },
      { status: 400 }
    );
  } catch (err) {
    console.error("[PATCH /api/admin/settings]", err);
    return NextResponse.json(
      { success: false, error: "Failed to save changes." },
      { status: 500 }
    );
  }
}
