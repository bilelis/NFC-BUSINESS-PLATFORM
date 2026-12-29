import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";
import { AdminLoginForm } from "@/components/admin/admin-login-form";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const supabaseConfigured = isSupabaseConfigured();

  if (supabaseConfigured) {
    const auth = await requireSuperAdmin();
    if (auth.ok) {
      const target =
        params.next &&
        params.next.startsWith("/admin") &&
        !params.next.startsWith("/admin/login")
          ? params.next
          : "/admin";
      redirect(target);
    }
  }

  return (
    <AdminLoginForm
      supabaseConfigured={supabaseConfigured}
      nextPath={params.next ?? "/admin"}
    />
  );
}
