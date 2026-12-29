"use client";

import * as React from "react";
import {
  ExternalLink,
  Globe,
  MapPin,
  Star,
} from "lucide-react";
import type { LinkType } from "@/types/database";
import { LINK_TYPES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export interface LinkTypeMeta {
  value: LinkType;
  label: string;
  defaultLabel: string;
  accentColor: string;
}

const META_MAP = new Map<LinkType, LinkTypeMeta>(
  LINK_TYPES.map((item) => [
    item.value,
    {
      value: item.value,
      label: item.label,
      defaultLabel: item.defaultLabel,
      accentColor: item.color,
    },
  ])
);

const FALLBACK_META: LinkTypeMeta = {
  value: "custom",
  label: "Link",
  defaultLabel: "Explore More",
  accentColor: "#8B5CF6",
};

export function getLinkTypeMeta(type: LinkType | string): LinkTypeMeta {
  return META_MAP.get(type as LinkType) ?? FALLBACK_META;
}

interface LinkIconProps {
  type: LinkType | string;
  className?: string;
  strokeWidth?: number;
}

/**
 * Maps NexTap link types to crisp Lucide icons and lightweight brand glyphs.
 * (lucide-react v1+ omits social brand icons, so clean inline SVG paths are used.)
 */
export function LinkIcon({
  type,
  className = "h-5 w-5",
  strokeWidth = 1.9,
}: LinkIconProps) {
  switch (type) {
    case "whatsapp":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(className)}
          aria-hidden="true"
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
          <path d="M9.5 9.2c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4-.1.6l-.5.6c.4.8 1.2 1.6 2 2l.6-.5c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3 0 .5-.4.7-.5.3-1.4.4-2.3 0a6.8 6.8 0 0 1-3.8-3.8c-.4-.9-.3-1.8 0-2.3Z" />
        </svg>
      );

    case "instagram":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(className)}
          aria-hidden="true"
        >
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      );

    case "facebook":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(className)}
          aria-hidden="true"
        >
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );

    case "tiktok":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(className)}
          aria-hidden="true"
        >
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      );

    case "linkedin":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(className)}
          aria-hidden="true"
        >
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect width="4" height="12" x="2" y="9" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );

    case "youtube":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(className)}
          aria-hidden="true"
        >
          <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
          <path d="m10 15 5-3-5-3z" />
        </svg>
      );

    case "google_reviews":
      return <Star className={cn(className)} strokeWidth={strokeWidth} aria-hidden="true" />;

    case "google_maps":
      return <MapPin className={cn(className)} strokeWidth={strokeWidth} aria-hidden="true" />;

    case "website":
      return <Globe className={cn(className)} strokeWidth={strokeWidth} aria-hidden="true" />;

    case "custom":
    default:
      return <ExternalLink className={cn(className)} strokeWidth={strokeWidth} aria-hidden="true" />;
  }
}
