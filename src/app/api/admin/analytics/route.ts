import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/supabase/admin";
import type { EventType } from "@/types";

type RangeParam = "7d" | "30d" | "90d" | "all";

const rangeSchema = z.enum(["7d", "30d", "90d", "all"]).default("30d");
const uuidSchema = z.string().uuid();

function getRangeStart(range: RangeParam): Date | null {
  if (range === "all") return null;
  const now = new Date();
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return start;
}

function toDateKey(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return date.toISOString().slice(0, 10);
}

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status }
    );
  }

  const rawRange = request.nextUrl.searchParams.get("range") ?? "30d";
  const parsedRange = rangeSchema.safeParse(rawRange);
  const range: RangeParam = parsedRange.success ? parsedRange.data : "30d";

  const rawBusinessId = request.nextUrl.searchParams.get("businessId")?.trim();
  const businessId =
    rawBusinessId && uuidSchema.safeParse(rawBusinessId).success
      ? rawBusinessId
      : null;

  try {
    const startDate = getRangeStart(range);

    let eventsQuery = auth.supabase
      .from("page_events")
      .select("id, business_id, event_type, link_type, created_at")
      .order("created_at", { ascending: false })
      .limit(10000);

    if (startDate) {
      eventsQuery = eventsQuery.gte("created_at", startDate.toISOString());
    }
    if (businessId) {
      eventsQuery = eventsQuery.eq("business_id", businessId);
    }

    const [eventsRes, businessesRes] = await Promise.all([
      eventsQuery,
      auth.supabase
        .from("businesses")
        .select("id, business_name, slug, category, is_active")
        .order("business_name", { ascending: true }),
    ]);

    if (eventsRes.error) {
      return NextResponse.json(
        { success: false, error: eventsRes.error.message },
        { status: 500 }
      );
    }
    if (businessesRes.error) {
      return NextResponse.json(
        { success: false, error: businessesRes.error.message },
        { status: 500 }
      );
    }

    const events = eventsRes.data ?? [];
    const businesses = businessesRes.data ?? [];
    const businessMap = new Map(businesses.map((b) => [b.id, b]));

    const totals = {
      page_view: 0,
      qr_scan: 0,
      nfc_tap: 0,
      link_click: 0,
      total: 0,
    };

    const dailyMap = new Map<
      string,
      {
        date: string;
        page_view: number;
        qr_scan: number;
        nfc_tap: number;
        link_click: number;
        visits: number;
        total: number;
      }
    >();

    // Seed continuous date buckets for fixed ranges so charts show honest zeros
    if (startDate) {
      const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
      for (let i = 0; i < days; i++) {
        const d = new Date(startDate);
        d.setUTCDate(startDate.getUTCDate() + i);
        const key = toDateKey(d);
        dailyMap.set(key, {
          date: key,
          page_view: 0,
          qr_scan: 0,
          nfc_tap: 0,
          link_click: 0,
          visits: 0,
          total: 0,
        });
      }
    }

    const linkCounts = new Map<string, number>();
    const businessStats = new Map<
      string,
      {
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
      }
    >();

    for (const ev of events) {
      const type = ev.event_type as EventType;
      totals[type] = (totals[type] ?? 0) + 1;
      totals.total += 1;

      const dateKey = toDateKey(ev.created_at);
      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, {
          date: dateKey,
          page_view: 0,
          qr_scan: 0,
          nfc_tap: 0,
          link_click: 0,
          visits: 0,
          total: 0,
        });
      }
      const bucket = dailyMap.get(dateKey)!;
      bucket[type] += 1;
      if (type !== "link_click") {
        bucket.visits += 1;
      }
      bucket.total += 1;

      if (type === "link_click") {
        const linkKey = (ev.link_type ?? "custom").toLowerCase();
        linkCounts.set(linkKey, (linkCounts.get(linkKey) ?? 0) + 1);
      }

      const biz = businessMap.get(ev.business_id);
      if (biz) {
        if (!businessStats.has(ev.business_id)) {
          businessStats.set(ev.business_id, {
            business_id: biz.id,
            business_name: biz.business_name,
            slug: biz.slug,
            category: biz.category,
            page_view: 0,
            qr_scan: 0,
            nfc_tap: 0,
            link_click: 0,
            visits: 0,
            total: 0,
          });
        }
        const entry = businessStats.get(ev.business_id)!;
        entry[type] += 1;
        if (type !== "link_click") {
          entry.visits += 1;
        }
        entry.total += 1;
      }
    }

    const timeseries = Array.from(dailyMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    const totalClicks = totals.link_click;
    const byLinkType = Array.from(linkCounts.entries())
      .map(([link_type, clicks]) => ({
        link_type,
        clicks,
        percentage:
          totalClicks > 0 ? Math.round((clicks / totalClicks) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.clicks - a.clicks);

    const topBusinesses = Array.from(businessStats.values())
      .sort((a, b) => b.visits - a.visits || b.total - a.total)
      .slice(0, 10);

    const recentActivity = events.slice(0, 20).map((ev) => {
      const biz = businessMap.get(ev.business_id);
      return {
        id: ev.id,
        business_id: ev.business_id,
        business_name: biz?.business_name ?? "Deleted business",
        business_slug: biz?.slug ?? "",
        event_type: ev.event_type as EventType,
        link_type: ev.link_type,
        created_at: ev.created_at,
      };
    });

    const totalVisits = totals.page_view + totals.qr_scan + totals.nfc_tap;

    return NextResponse.json({
      success: true,
      data: {
        range,
        businessId,
        totals: {
          ...totals,
          visits: totalVisits,
        },
        timeseries,
        byLinkType,
        topBusinesses,
        recentActivity,
        businesses: businesses.map((b) => ({
          id: b.id,
          business_name: b.business_name,
          slug: b.slug,
        })),
        eventDistribution: [
          { event_type: "page_view" as EventType, count: totals.page_view },
          { event_type: "qr_scan" as EventType, count: totals.qr_scan },
          { event_type: "nfc_tap" as EventType, count: totals.nfc_tap },
          { event_type: "link_click" as EventType, count: totals.link_click },
        ],
      },
    });
  } catch (err) {
    console.error("[GET /api/admin/analytics]", err);
    return NextResponse.json(
      { success: false, error: "Failed to load analytics." },
      { status: 500 }
    );
  }
}
