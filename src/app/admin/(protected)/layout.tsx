import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { requireSuperAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";
import { AdminShell } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    redirect("/admin/login");
  }

  const auth = await requireSuperAdmin();

  if (!auth.ok) {
    if (auth.status === 401) {
      redirect("/admin/login");
    }

    if (auth.status === 503) {
      return (
        <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4 py-12">
          <Card className="w-full max-w-md border-border">
            <CardHeader className="text-center">
              <CardTitle>Service Temporarily Unavailable</CardTitle>
              <CardDescription>
                We could not reach the authentication service right now. Please try again shortly.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button asChild>
                <Link href="/admin">Try Again</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/">Return to Public Site</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    // 403 — authenticated user without super_admin role
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4 py-12">
        <Card className="w-full max-w-md border-destructive/30">
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              Your account does not have administrator access.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button asChild variant="outline">
              <Link href="/">Return to Public Site</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/admin/login">Switch Account</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { data: settings } = await auth.supabase
    .from("site_settings")
    .select("brand_name")
    .eq("id", 1)
    .maybeSingle();

  return (
    <AdminShell
      userEmail={auth.user.email}
      brandName={settings?.brand_name ?? "NexTap"}
    >
      {children}
    </AdminShell>
  );
}
