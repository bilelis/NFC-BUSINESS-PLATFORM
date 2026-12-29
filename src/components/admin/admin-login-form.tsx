"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Lock, Mail, Nfc } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/theme-toggle";
import { SupabaseSetupBanner } from "./supabase-setup-banner";

interface AdminLoginFormProps {
  supabaseConfigured: boolean;
  nextPath?: string;
}

export function AdminLoginForm({
  supabaseConfigured,
  nextPath = "/admin",
}: AdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const supabase = createClient();
      if (!supabase) {
        setError(
          "Supabase is not configured. Add your environment variables first."
        );
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message || "Invalid email or password.");
        return;
      }

      toast.success("Signed in successfully.");
      const safeTarget =
        nextPath.startsWith("/admin") && !nextPath.startsWith("/admin/login")
          ? nextPath
          : "/admin";
      router.push(safeTarget);
      router.refresh();
    } catch {
      setError("An unexpected error occurred while signing in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-16 pb-safe">
      <div className="pointer-events-none fixed inset-0 grid-bg opacity-40" />

      <div className="fixed inset-x-0 top-0 z-10 flex items-center justify-between px-4 py-3 sm:inset-x-auto sm:right-4 sm:top-4 sm:justify-end sm:p-0 sm:gap-2">
        <Button asChild variant="ghost" size="sm" className="min-h-[40px] sm:min-h-[36px]">
          <Link href="/">
            <ArrowLeft className="h-3.5 w-3.5" />
            Public Site
          </Link>
        </Button>
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-2xl min-w-0 space-y-6">
        <div className="flex flex-col items-center text-center">
          <Link href="/" className="mb-4 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md">
              <Nfc className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight">NexTap</span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Super Admin Console
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Sign in with your administrator account to manage businesses, NFC cards, and analytics.
          </p>
        </div>

        {!supabaseConfigured ? (
          <SupabaseSetupBanner
            title="Supabase authentication is not configured yet"
            description="To sign in to the Super Admin Dashboard, configure your Supabase project keys in .env.local, run the SQL migrations, and assign super_admin role to your profile."
          />
        ) : (
          <Card className="mx-auto max-w-md border-border bg-card/85 shadow-xl backdrop-blur-md">
            <CardHeader>
              <CardTitle className="text-lg">Sign in</CardTitle>
              <CardDescription>
                Requires an authenticated account with{" "}
                <code className="rounded bg-muted px-1 py-0.5 text-xs">
                  super_admin
                </code>{" "}
                role.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
                    {error}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="admin-email">Email Address</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="admin-email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder="admin@nextap.ma"
                      className="min-h-[44px] pl-9 text-base sm:min-h-[40px] sm:text-sm"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="admin-password">Password</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="admin-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      placeholder="••••••••"
                      className="min-h-[44px] pl-9 text-base sm:min-h-[40px] sm:text-sm"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>

                <Button type="submit" className="min-h-[44px] w-full sm:min-h-[40px]" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    "Sign in to Admin"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
