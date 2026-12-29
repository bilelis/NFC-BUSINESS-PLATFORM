function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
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

export function getSupabaseUrl(): string | undefined {
  const value = readEnv("NEXT_PUBLIC_SUPABASE_URL");
  return isPlaceholder(value) ? undefined : value;
}

export function getSupabaseAnonKey(): string | undefined {
  const value = readEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  return isPlaceholder(value) ? undefined : value;
}

export function getSupabaseServiceRoleKey(): string | undefined {
  // Never access server-only secrets in browser bundles
  if (typeof window !== "undefined") return undefined;
  const value = readEnv("SUPABASE_SERVICE_ROLE_KEY");
  return isPlaceholder(value) ? undefined : value;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}

export function getSiteUrl(): string {
  const configured = readEnv("NEXT_PUBLIC_SITE_URL");
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const vercelUrl = readEnv("VERCEL_URL");
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
}

export function getSiteName(): string {
  return readEnv("NEXT_PUBLIC_SITE_NAME") ?? "NexTap";
}
