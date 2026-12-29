export * from "./database";

import type {
  Business,
  BusinessCard,
  BusinessLink,
  EventType,
  LinkType,
} from "./database";

export interface BusinessWithRelations extends Business {
  business_links: BusinessLink[];
  business_card: BusinessCard | null;
}

export interface BusinessPageViewProps {
  business: BusinessWithRelations;
  demoMode?: boolean;
  siteUrl?: string;
}

export interface DashboardStats {
  totalBusinesses: number;
  activeBusinesses: number;
  inactiveBusinesses: number;
  totalViews: number;
  totalQrScans: number;
  totalNfcTaps: number;
  totalLinkClicks: number;
  unreadMessages: number;
  recentBusinesses: BusinessWithRelations[];
  recentActivity: Array<{
    id: string;
    business_id: string;
    business_name: string;
    business_slug: string;
    event_type: EventType;
    link_type: LinkType | string | null;
    created_at: string;
  }>;
}

export interface AnalyticsTimeseriesPoint {
  date: string;
  page_view: number;
  qr_scan: number;
  nfc_tap: number;
  link_click: number;
  total: number;
}

export interface AnalyticsTopBusiness {
  business_id: string;
  business_name: string;
  slug: string;
  category: string;
  page_view: number;
  qr_scan: number;
  nfc_tap: number;
  link_click: number;
  total: number;
}

export interface AnalyticsLinkBreakdown {
  link_type: string;
  clicks: number;
  percentage: number;
}

export interface AnalyticsData {
  rangeDays: number;
  businessId: string | null;
  totals: {
    page_view: number;
    qr_scan: number;
    nfc_tap: number;
    link_click: number;
    total: number;
  };
  timeseries: AnalyticsTimeseriesPoint[];
  byLinkType: AnalyticsLinkBreakdown[];
  topBusinesses: AnalyticsTopBusiness[];
  eventDistribution: Array<{
    event_type: EventType;
    count: number;
  }>;
}

export type ApiResponse<T = unknown> =
  | { success: true; data: T; error?: never }
  | {
      success: false;
      error: string;
      details?: Record<string, string[] | undefined>;
      data?: never;
    };
