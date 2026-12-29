import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseConfigured = isSupabaseConfigured();
  let databaseConnected = false;

  if (supabaseConfigured) {
    try {
      const supabase = await createClient();
      if (supabase) {
        const { error } = await supabase
          .from("site_settings")
          .select("id")
          .limit(1);
        databaseConnected = !error;
      }
    } catch {
      databaseConnected = false;
    }
  }

  return NextResponse.json(
    {
      status: "ok",
      supabaseConfigured,
      databaseConnected,
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
