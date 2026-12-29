function cleanEnv(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const lower = value.toLowerCase();
  return (
    lower.includes("your-project-ref") ||
    lower.includes("your-supabase-") ||
    lower === "placeholder"
  );
}

// Next.js only inlines NEXT_PUBLIC_* variables into client bundles when they
// are accessed via static dot notation (never dynamic bracket lookup).
export function getSupabaseUrl(): string | undefined {
  const value = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  return isPlaceholder(value) ? undefined : value;
}

export function getSupabaseAnonKey(): string | undefined {
  const value = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return isPlaceholder(value) ? undefined : value;
}

export function getSupabaseServiceRoleKey(): string | undefined {
  // Never access server-only secrets in browser bundles
  if (typeof window !== "undefined") return undefined;
  const value = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
  return isPlaceholder(value) ? undefined : value;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}

export function getSiteUrl(): string {
  const configured = cleanEnv(process.env.NEXT_PUBLIC_SITE_URL);
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, "");
  }
  const vercelUrl = cleanEnv(process.env.VERCEL_URL);
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
}

export function getSiteName(): string {
  return cleanEnv(process.env.NEXT_PUBLIC_SITE_NAME) ?? "NexTap";
}
