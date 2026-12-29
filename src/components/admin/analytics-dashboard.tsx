"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  Eye,
  Info,
  Loader2,
  MousePointerClick,
  Nfc,
  QrCode,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { EventType } from "@/types";

type RangeValue = "7d" | "30d" | "90d" | "all";

interface AnalyticsPayload {
  range: RangeValue;
  businessId: string | null;
  totals: {
    page_view: number;
    qr_scan: number;
    nfc_tap: number;
    link_click: number;
    visits: number;
    total: number;
  };
  timeseries: Array<{
    date: string;
    page_view: number;
    qr_scan: number;
    nfc_tap: number;
    link_click: number;
    visits: number;
    total: number;
  }>;
  byLinkType: Array<{
    link_type: string;
    clicks: number;
    percentage: number;
  }>;
  topBusinesses: Array<{
    business_id: string;
    business_name: string;
    slug: string;
    category: string;
    page_view: number;
    qr_scan: number;
    nfc_tap: number;
    link_click: number;
    visits: number;
    total: number;
  }>;
  recentActivity: Array<{
    id: string;
    business_id: string;
    business_name: string;
    business_slug: string;
    event_type: EventType;
    link_type: string | null;
    created_at: string;
  }>;
}

const EVENT_LABELS: Record<EventType, string> = {
  page_view: "Page View",
  qr_scan: "QR Scan",
  nfc_tap: "NFC Tap",
  link_click: "Button Click",
};

const LINK_TYPE_LABELS: Record<string, string> = {
  whatsapp: "WhatsApp",
  google_reviews: "Google Reviews",
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  website: "Website",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  google_maps: "Google Maps",
  custom: "Custom",
};

function shortDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function AnalyticsDashboard() {
  const [range, setRange] = React.useState<RangeValue>("30d");
  const [data, setData] = React.useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadAnalytics = React.useCallback(async (selectedRange: RangeValue) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/analytics?range=${selectedRange}`);
      const payload = (await res.json()) as {
        success: boolean;
        data?: AnalyticsPayload;
        error?: string;
      };
      if (!res.ok || !payload.success || !payload.data) {
        throw new Error(payload.error ?? "Failed to load analytics.");
      }
      setData(payload.data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load analytics.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAnalytics(range);
  }, [range, loadAnalytics]);

  const clicksFor = (key: string) =>
    data?.byLinkType.find((b) => b.link_type === key)?.clicks ?? 0;

  return (
    <div className="space-y-6">
      {/* Header + Date Filter */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Privacy-first, aggregate interaction tracking across all business pages.
          </p>
        </div>

        <Tabs value={range} onValueChange={(v) => setRange(v as RangeValue)}>
          <TabsList>
            <TabsTrigger value="7d">7 days</TabsTrigger>
            <TabsTrigger value="30d">30 days</TabsTrigger>
            <TabsTrigger value="90d">90 days</TabsTrigger>
            <TabsTrigger value="all">All time</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Honest Google Reviews Tracking Note */}
      <div className="flex items-start gap-3 rounded-xl border border-indigo-500/25 bg-indigo-500/8 px-4 py-3 text-xs leading-relaxed text-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>
          <strong>Honest metric note:</strong> Google Reviews clicks track button
          taps only — they do not confirm a review was submitted on Google. No
          visitor IP addresses, cookies, or personal data are stored.
        </p>
      </div>

      {error && !loading && (
        <Card className="border-destructive/40 p-6 text-center text-sm text-destructive">
          {error}
        </Card>
      )}

      {/* Primary KPIs: Clearly separating Page Views, QR Scans, NFC Taps, Button Clicks */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardDescription className="text-xs font-medium uppercase tracking-wider">
              Page Views
            </CardDescription>
            <Eye className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">
              {loading && !data ? "—" : (data?.totals.page_view ?? 0).toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Direct opens &amp; refreshes
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardDescription className="text-xs font-medium uppercase tracking-wider">
              QR Scans
            </CardDescription>
            <QrCode className="h-4 w-4 text-cyan-500" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">
              {loading && !data ? "—" : (data?.totals.qr_scan ?? 0).toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Visits via <code className="font-mono">?src=qr</code>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardDescription className="text-xs font-medium uppercase tracking-wider">
              NFC Taps
            </CardDescription>
            <Nfc className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">
              {loading && !data ? "—" : (data?.totals.nfc_tap ?? 0).toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Visits via <code className="font-mono">?src=nfc</code>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardDescription className="text-xs font-medium uppercase tracking-wider">
              Button Clicks
            </CardDescription>
            <MousePointerClick className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">
              {loading && !data ? "—" : (data?.totals.link_click ?? 0).toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              All outbound action taps
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Key Button Click Breakdown */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { key: "whatsapp", label: "WhatsApp Clicks", color: "bg-emerald-500" },
          { key: "google_reviews", label: "Google Reviews Taps", color: "bg-blue-500" },
          { key: "instagram", label: "Instagram Clicks", color: "bg-pink-500" },
          { key: "website", label: "Website Clicks", color: "bg-indigo-500" },
        ].map((item) => (
          <Card key={item.key} className="px-4 py-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                <span className="text-xs font-medium text-muted-foreground">
                  {item.label}
                </span>
              </div>
              <span className="text-lg font-bold">
                {loading && !data ? "—" : clicksFor(item.key).toLocaleString()}
              </span>
            </div>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4 text-primary" />
              Visits vs. Link Clicks
            </CardTitle>
            <CardDescription>
              Visits combine page views, QR scans, and NFC taps.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading && !data ? (
              <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading trend data...
              </div>
            ) : !data || data.timeseries.length === 0 ? (
              <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                No events recorded in this period yet.
              </div>
            ) : (
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.timeseries}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="visitsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="clicksGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={shortDate}
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        border: "1px solid var(--border)",
                        borderRadius: "0.75rem",
                        fontSize: "12px",
                      }}
                      labelFormatter={(val) => shortDate(String(val))}
                    />
                    <Area
                      type="monotone"
                      dataKey="visits"
                      name="Visits"
                      stroke="#6366f1"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#visitsGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="link_click"
                      name="Button Clicks"
                      stroke="#22d3ee"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#clicksGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-primary" />
              Clicks by Link Type
            </CardTitle>
            <CardDescription>Distribution of button taps.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading && !data ? (
              <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading breakdown...
              </div>
            ) : !data || data.byLinkType.length === 0 ? (
              <div className="flex h-[280px] items-center justify-center text-center text-sm text-muted-foreground">
                No button clicks recorded yet.
              </div>
            ) : (
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.byLinkType.map((item) => ({
                      ...item,
                      label: LINK_TYPE_LABELS[item.link_type] ?? item.link_type,
                    }))}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={96}
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        border: "1px solid var(--border)",
                        borderRadius: "0.75rem",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="clicks" name="Clicks" fill="#6366f1" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Leaderboard & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base">Most Visited Businesses</CardTitle>
            <CardDescription>Ranked by visits (views + QR + NFC).</CardDescription>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Business</TableHead>
                <TableHead className="text-right">Visits</TableHead>
                <TableHead className="text-right">Clicks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!data || data.topBusinesses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="py-8 text-center text-xs text-muted-foreground">
                    No business activity recorded in this period yet.
                  </TableCell>
                </TableRow>
              ) : (
                data.topBusinesses.map((biz) => (
                  <TableRow key={biz.business_id}>
                    <TableCell>
                      <Link
                        href={`/admin/businesses/${biz.business_id}`}
                        className="font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {biz.business_name}
                      </Link>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        /{biz.slug}
                      </p>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {biz.visits.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {biz.link_click.toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base">Recent Activity Feed</CardTitle>
            <CardDescription>Latest 20 recorded events.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {!data || data.recentActivity.length === 0 ? (
              <div className="px-6 py-8 text-center text-xs text-muted-foreground">
                No recent events yet.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {data.recentActivity.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-center justify-between gap-3 px-6 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {ev.business_name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={
                            ev.event_type === "nfc_tap"
                              ? "success"
                              : ev.event_type === "qr_scan"
                                ? "default"
                                : "secondary"
                          }
                          className="px-1.5 py-0 text-[10px]"
                        >
                          {EVENT_LABELS[ev.event_type]}
                        </Badge>
                        {ev.link_type && (
                          <span className="text-[11px] text-muted-foreground">
                            {LINK_TYPE_LABELS[ev.link_type] ?? ev.link_type}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {formatDate(ev.created_at, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
