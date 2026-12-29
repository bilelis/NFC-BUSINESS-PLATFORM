import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "./server";
import type { Database, Profile } from "@/types/database";

export type SuperAdminCheckResult =
  | {
      ok: true;
      user: User;
      profile: Profile;
      supabase: SupabaseClient<Database>;
    }
  | {
      ok: false;
      status: 401 | 403 | 503;
      error: string;
    };

/**
 * Verifies the caller is authenticated AND has `profiles.role === 'super_admin'`.
 * Never trusts `user_metadata` or `raw_user_meta_data` for authorization.
 */
export async function requireSuperAdmin(): Promise<SuperAdminCheckResult> {
  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false,
      status: 503,
      error:
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      status: 401,
      error: "Authentication required.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, role, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return {
      ok: false,
      status: 403,
      error: "Account profile not found.",
    };
  }

  if (profile.role !== "super_admin") {
    return {
      ok: false,
      status: 403,
      error: "Forbidden: super admin access required.",
    };
  }

  return {
    ok: true,
    user,
    profile,
    supabase,
  };
}

export async function isSuperAdminServer(): Promise<boolean> {
  const result = await requireSuperAdmin();
  return result.ok;
}
