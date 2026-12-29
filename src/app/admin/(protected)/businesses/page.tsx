import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { requireSuperAdmin } from "@/lib/supabase/admin";
import { getSiteUrl } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { BusinessesTable } from "@/components/admin/businesses-table";
import type {
  Business,
  BusinessCard,
  BusinessLink,
  BusinessWithRelations,
} from "@/types";

export const dynamic = "force-dynamic";

function normalizeCard(
  rel: BusinessCard | BusinessCard[] | null | undefined
): BusinessCard | null {
  if (!rel) return null;
  if (Array.isArray(rel)) return rel[0] ?? null;
  return rel;
}

export default async function AdminBusinessesPage() {
  const auth = await requireSuperAdmin();
  if (!auth.ok) {
    return null;
  }

  const { data, count } = await auth.supabase
    .from("businesses")
    .select("*, business_links(*), business_cards(*)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(0, 9);

  const items: BusinessWithRelations[] = (data ?? []).map((row) => {
    const typed = row as unknown as Business & {
      business_links?: BusinessLink[] | null;
      business_cards?: BusinessCard | BusinessCard[] | null;
    };
    const { business_links, business_cards, ...rest } = typed;
    return {
      ...rest,
      business_links: [...(business_links ?? [])].sort(
        (a, b) => a.display_order - b.display_order
      ),
      business_card: normalizeCard(business_cards),
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Businesses</h1>
          <p className="text-sm text-muted-foreground">
            Manage client digital business pages, NFC card statuses, and QR codes.
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/admin/businesses/new">
            <PlusCircle className="h-3.5 w-3.5" />
            Add Business
          </Link>
        </Button>
      </div>

      <BusinessesTable
        initialItems={items}
        initialTotal={count ?? items.length}
        siteUrl={getSiteUrl()}
      />
    </div>
  );
}
