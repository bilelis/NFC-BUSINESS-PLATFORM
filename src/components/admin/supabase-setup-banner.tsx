import Link from "next/link";
import { Database, ExternalLink, FileCode2, ShieldCheck, Terminal } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface SupabaseSetupBannerProps {
  compact?: boolean;
  title?: string;
  description?: string;
}

export function SupabaseSetupBanner({
  compact = false,
  title = "Supabase connection required",
  description = "The admin dashboard reads and writes real records directly from Supabase PostgreSQL, Auth, and Storage. Configure your environment variables to unlock live management.",
}: SupabaseSetupBannerProps) {
  return (
    <Card className="border-amber-500/30 bg-card/80 shadow-sm">
      <CardHeader className={compact ? "pb-3" : undefined}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-500">
            <Database className="h-4.5 w-4.5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
              <Badge variant="warning">Setup Needed</Badge>
            </div>
            <CardDescription className="mt-1">{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border border-border bg-muted/40 p-3.5">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <FileCode2 className="h-3.5 w-3.5 text-primary" />
              1. Add .env.local
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Set <code className="break-all rounded bg-background px-1 py-0.5 text-foreground">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code className="break-all rounded bg-background px-1 py-0.5 text-foreground">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and optionally{" "}
              <code className="break-all rounded bg-background px-1 py-0.5 text-foreground">NEXT_PUBLIC_SITE_URL</code>.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-muted/40 p-3.5">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Terminal className="h-3.5 w-3.5 text-primary" />
              2. Run SQL Migrations
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Apply the SQL files inside{" "}
              <code className="rounded bg-background px-1 py-0.5 text-foreground">supabase/migrations/</code>{" "}
              in order via the Supabase SQL Editor or CLI.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-muted/40 p-3.5">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              3. Promote Super Admin
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Create your auth user in Supabase, then update{" "}
              <code className="rounded bg-background px-1 py-0.5 text-foreground">profiles.role = &apos;super_admin&apos;</code>{" "}
              for that account ID.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Button asChild variant="outline" size="sm">
            <Link href="/">
              <ExternalLink className="h-3.5 w-3.5" />
              Back to Public Site
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link href="/demo/restaurant">View Live Demo Page</Link>
          </Button>
          <span className="text-xs text-muted-foreground">
            Full instructions in <code className="rounded bg-muted px-1 py-0.5">docs/DATABASE.md</code> &amp;{" "}
            <code className="rounded bg-muted px-1 py-0.5">docs/DEPLOYMENT.md</code>
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
