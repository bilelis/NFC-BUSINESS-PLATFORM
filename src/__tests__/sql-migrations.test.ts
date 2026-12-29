import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATIONS_DIR = path.resolve(process.cwd(), "supabase/migrations");

function readMigrations() {
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  return files.map((file) => ({
    file,
    content: fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8"),
  }));
}

describe("Supabase SQL migrations static security audit", () => {
  const migrations = readMigrations();
  const combinedSql = migrations.map((m) => m.content).join("\n\n");

  it("contains all expected migration files", () => {
    expect(migrations.length).toBeGreaterThanOrEqual(4);
  });

  it("enables Row Level Security on every CREATE TABLE public.*", () => {
    const createTableRegex =
      /create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z_][a-z0-9_]*)/gi;
    const tables = new Set<string>();

    let match: RegExpExecArray | null;
    while ((match = createTableRegex.exec(combinedSql)) !== null) {
      tables.add(match[1].toLowerCase());
    }

    expect(tables.size).toBeGreaterThanOrEqual(10);

    for (const table of tables) {
      const rlsRegex = new RegExp(
        `alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security`,
        "i"
      );
      expect(
        rlsRegex.test(combinedSql),
        `Missing ENABLE ROW LEVEL SECURITY for public.${table}`
      ).toBe(true);
    }
  });

  it("contains zero references to user_metadata or raw_user_meta_data", () => {
    for (const { file, content } of migrations) {
      expect(
        /user_metadata|raw_user_meta_data/i.test(content),
        `Forbidden metadata reference found in ${file}`
      ).toBe(false);
    }
  });

  it("defines private.is_super_admin() with SECURITY DEFINER and search_path = ''", () => {
    const fnRegex =
      /create\s+or\s+replace\s+function\s+private\.is_super_admin\(\)[\s\S]*?as\s+\$\$/i;
    const match = fnRegex.exec(combinedSql);
    expect(match, "private.is_super_admin() definition missing").not.toBeNull();

    const header = match?.[0] ?? "";
    expect(header).toMatch(/security\s+definer/i);
    expect(header).toMatch(/set\s+search_path\s*=\s*''/i);
  });

  it("configures business-assets storage bucket with SELECT, INSERT, UPDATE, and DELETE policies", () => {
    expect(combinedSql).toMatch(/insert\s+into\s+storage\.buckets/i);
    expect(combinedSql).toMatch(/'business-assets'/);

    const ops = ["select", "insert", "update", "delete"];
    for (const op of ops) {
      const policyRegex = new RegExp(
        `create\\s+policy\\s+\\S+\\s+on\\s+storage\\.objects\\s+for\\s+${op}\\b[\\s\\S]*?business-assets`,
        "i"
      );
      expect(
        policyRegex.test(combinedSql),
        `Missing ${op.toUpperCase()} policy for storage.objects bucket business-assets`
      ).toBe(true);
    }
  });

  it("ensures public.page_events has no visitor PII columns", () => {
    const tableRegex =
      /create\s+table\s+(?:if\s+not\s+exists\s+)?public\.page_events\s*\(([\s\S]*?)\);/i;
    const match = tableRegex.exec(combinedSql);
    expect(match, "public.page_events table definition missing").not.toBeNull();

    const body = match?.[1] ?? "";
    const columnNames = body
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("--") && !line.startsWith("constraint"))
      .map((line) => line.split(/\s+/)[0]?.toLowerCase())
      .filter(Boolean);

    const forbiddenPiiColumns = [
      "ip",
      "ip_address",
      "user_agent",
      "email",
      "device_id",
      "visitor_id",
      "fingerprint",
    ];

    for (const forbidden of forbiddenPiiColumns) {
      expect(
        columnNames.includes(forbidden),
        `Forbidden PII column "${forbidden}" found in public.page_events`
      ).toBe(false);
    }

    expect(columnNames).toEqual(
      expect.arrayContaining(["id", "business_id", "event_type", "link_type", "created_at"])
    );
  });

  it("defines public.get_business_slug_status RPC returning only status tokens", () => {
    const rpcRegex =
      /create\s+or\s+replace\s+function\s+public\.get_business_slug_status\([\s\S]*?\$\$;/i;
    const match = rpcRegex.exec(combinedSql);
    expect(match, "get_business_slug_status RPC missing").not.toBeNull();

    const body = match?.[0] ?? "";
    expect(body).toMatch(/set\s+search_path\s*=\s*''/i);
    expect(body).toContain("'active'");
    expect(body).toContain("'inactive'");
    expect(body).toContain("'not_found'");
  });

  it("keeps Phase 2 loyalty tables compliant with Google Reviews separation comments", () => {
    const loyaltyMigration = migrations.find((m) =>
      m.file.toLowerCase().includes("loyalty")
    );
    expect(loyaltyMigration, "Phase 2 loyalty migration missing").toBeDefined();

    const content = loyaltyMigration?.content ?? "";
    expect(content).toMatch(/create\s+table\s+if\s+not\s+exists\s+public\.loyalty_programs/i);
    expect(content).toMatch(/create\s+table\s+if\s+not\s+exists\s+public\.loyalty_members/i);
    expect(content).toMatch(/create\s+table\s+if\s+not\s+exists\s+public\.loyalty_transactions/i);
    expect(content).toMatch(/strictly\s+separated\s+from\s+google\s+reviews/i);
    expect(content).toMatch(/never\s+.*reward.*positive\s+.*reviews|never\s+award\s+stamps/i);
  });
});
