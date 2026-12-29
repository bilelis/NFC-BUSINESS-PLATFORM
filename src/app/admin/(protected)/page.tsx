import Link from "next/link";
import {
  Activity,
  Building2,
  CheckCircle2,
  ExternalLink,
  Layers,
  MousePointerClick,
  Nfc,
  Pencil,
  PlusCircle,
  QrCode,
  XCircle,
} from "lucide-react";
import { requireSuperAdmin } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const auth = await requireSuperAdmin();
  if (!auth.ok) {
    return null;
  }

  const [
    totalBusinessesRes,
    activeBusinessesRes,
    inactiveBusinessesRes,
    totalCardsRes,
    qrScansRes,
    pageViewsRes,
    nfcTapsRes,
    linkClicksRes,
    recentBusinessesRes,
  ] = await Promise.all([
    auth.supabase
      .from("businesses")
      .select("id", { count: "exact", head: true }),
    auth.supabase
      .from("businesses")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    auth.supabase
      .from("businesses")
      .select("id", { count: "exact", head: true })
      .eq("is_active", false),
    auth.supabase
      .from("business_cards")
      .select("id", { count: "exact", head: true }),
    auth.supabase
      .from("page_events")
      .select("id", { count: "exact", head: true })
      .eq("event_type", "qr_scan"),
    auth.supabase
      .from("page_events")
      .select("id", { count: "exact", head: true })
      .eq("event_type", "page_view"),
    auth.supabase
      .from("page_events")
      .select("id", { count: "exact", head: true })
      .eq("event_type", "nfc_tap"),
    auth.supabase
      .from("page_events")
      .select("id", { count: "exact", head: true })
      .eq("event_type", "link_click"),
    auth.supabase
      .from("businesses")
      .select("id, business_name, slug, category, city, is_active, created_at, logo_url, primary_color, secondary_color")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const totalBusinesses = totalBusinessesRes.count ?? 0;
  const activeBusinesses = activeBusinessesRes.count ?? 0;
  const inactiveBusinesses = inactiveBusinessesRes.count ?? 0;
  const totalCards = totalCardsRes.count ?? 0;
  const totalQrScans = qrScansRes.count ?? 0;
  const totalPageViews = pageViewsRes.count ?? 0;
  const totalNfcTaps = nfcTapsRes.count ?? 0;
  const totalPageVisits = totalPageViews + totalNfcTaps + totalQrScans;
  const totalButtonClicks = linkClicksRes.count ?? 0;
  const recentBusinesses = recentBusinessesRes.data ?? [];

  const kpis = [
    {
      label: "Total Businesses",
      value: totalBusinesses,
      hint: "Registered client profiles",
      icon: Building2,
      accent: "text-primary",
    },
    {
      label: "Active Businesses",
      value: activeBusinesses,
      hint: "Published & live",
      icon: CheckCircle2,
      accent: "text-emerald-500",
    },
    {
      label: "Inactive Businesses",
      value: inactiveBusinesses,
      hint: "Paused or drafted",
      icon: XCircle,
      accent: "text-amber-500",
    },
    {
      label: "Generated Pages",
      value: totalBusinesses,
      hint: "Unique /[slug] URLs",
      icon: Layers,
      accent: "text-indigo-400",
    },
    {
      label: "NFC Cards Registered",
      value: totalCards,
      hint: "Provisioned card records",
      icon: Nfc,
      accent: "text-violet-400",
    },
    {
      label: "Total QR Scans",
      value: totalQrScans,
      hint: "Tracked via ?src=qr",
      icon: QrCode,
      accent: "text-cyan-500",
    },
    {
      label: "Total Page Visits",
      value: totalPageVisits,
      hint: `${totalPageViews} views · ${totalNfcTaps} NFC · ${totalQrScans} QR`,
      icon: Activity,
      accent: "text-blue-500",
    },
    {
      label: "Total Button Clicks",
      value: totalButtonClicks,
      hint: "Outbound link_click taps only",
      icon: MousePointerClick,
      accent: "text-pink-500",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Overview</h1>
          <p className="text-sm text-muted-foreground">
            Live metrics queried directly from your Supabase database.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Button asChild variant="outline" size="sm" className="min-h-[40px] sm:min-h-[36px]">
            <Link href="/admin/analytics">View Analytics</Link>
          </Button>
          <Button asChild size="sm" className="min-h-[40px] sm:min-h-[36px]">
            <Link href="/admin/businesses/new">
              <PlusCircle className="h-3.5 w-3.5" />
              Add Business
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="min-w-0">
              <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 p-3.5 pb-1.5 sm:p-6 sm:pb-2">
                <CardDescription className="min-w-0 text-[10px] font-medium uppercase leading-tight tracking-wider sm:text-xs">
                  {kpi.label}
                </CardDescription>
                <Icon className={`h-4 w-4 shrink-0 ${kpi.accent}`} />
              </CardHeader>
              <CardContent className="p-3.5 pt-0 sm:p-6 sm:pt-0">
                <p className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {kpi.value.toLocaleString()}
                </p>
                <p className="mt-1 break-words text-[11px] leading-snug text-muted-foreground sm:text-xs">
                  {kpi.hint}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recently Created Businesses */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 p-4 sm:items-center sm:p-6">
          <div className="min-w-0">
            <CardTitle className="text-base">Recently Created Businesses</CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Quick access to preview public pages or edit configurations.
            </CardDescription>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0 min-h-[36px]">
            <Link href="/admin/businesses">Manage All</Link>
          </Button>
        </CardHeader>

        {/* Mobile Card List */}
        <div className="divide-y divide-border border-t border-border md:hidden">
          {recentBusinesses.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                <p className="text-sm font-medium text-foreground">
                  No businesses created yet
                </p>
                <p className="text-xs text-muted-foreground">
                  Add your first business to generate its public page, QR code, and NFC card record.
                </p>
                <Button asChild size="sm" className="mt-2 min-h-[40px]">
                  <Link href="/admin/businesses/new">
                    <PlusCircle className="h-3.5 w-3.5" />
                    Create First Business
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            recentBusinesses.map((biz) => (
              <div key={biz.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border text-xs font-semibold"
                      style={{
                        backgroundColor: biz.secondary_color,
                        color: biz.primary_color,
                      }}
                    >
                      {biz.logo_url ? (
                        <img
                          src={biz.logo_url}
                          alt={biz.business_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        biz.business_name.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {biz.business_name}
                      </p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        /{biz.slug}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={biz.is_active ? "success" : "outline"}
                    className="shrink-0"
                  >
                    {biz.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-muted-foreground">
                  <Badge variant="secondary">{biz.category}</Badge>
                  {biz.city && <span>{biz.city}</span>}
                  <span>• {formatDate(biz.created_at)}</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button asChild variant="outline" size="sm" className="min-h-[40px] w-full">
                    <a
                      href={`/${encodeURIComponent(biz.slug)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      View
                    </a>
                  </Button>
                  <Button asChild size="sm" className="min-h-[40px] w-full">
                    <Link href={`/admin/businesses/${biz.id}`}>
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Business</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentBusinesses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                      <p className="text-sm font-medium text-foreground">
                        No businesses created yet
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Add your first business to generate its public page, QR code, and NFC card record.
                      </p>
                      <Button asChild size="sm" className="mt-2">
                        <Link href="/admin/businesses/new">
                          <PlusCircle className="h-3.5 w-3.5" />
                          Create First Business
                        </Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                recentBusinesses.map((biz) => (
                  <TableRow key={biz.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border text-xs font-semibold"
                          style={{
                            backgroundColor: biz.secondary_color,
                            color: biz.primary_color,
                          }}
                        >
                          {biz.logo_url ? (
                            <img
                              src={biz.logo_url}
                              alt={biz.business_name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            biz.business_name.slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {biz.business_name}
                          </p>
                          <p className="truncate font-mono text-[11px] text-muted-foreground">
                            /{biz.slug}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{biz.category}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {biz.city || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={biz.is_active ? "success" : "outline"}>
                        {biz.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(biz.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button asChild variant="ghost" size="sm">
                          <a
                            href={`/${encodeURIComponent(biz.slug)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Preview
                          </a>
                        </Button>
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/admin/businesses/${biz.id}`}>
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
