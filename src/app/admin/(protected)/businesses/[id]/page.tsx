import { notFound } from "next/navigation";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/supabase/admin";
import { getSiteUrl } from "@/lib/env";
import { BusinessForm } from "@/components/admin/business-form";
import type {
  Business,
  BusinessCard,
  BusinessLink,
  BusinessWithRelations,
} from "@/types";

export const dynamic = "force-dynamic";

const uuidSchema = z.string().uuid();

function normalizeCard(
  rel: BusinessCard | BusinessCard[] | null | undefined
): BusinessCard | null {
  if (!rel) return null;
  if (Array.isArray(rel)) return rel[0] ?? null;
  return rel;
}

export default async function EditBusinessPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    notFound();
  }

  const auth = await requireSuperAdmin();
  if (!auth.ok) {
    return null;
  }

  const { data } = await auth.supabase
    .from("businesses")
    .select("*, business_links(*), business_cards(*)")
    .eq("id", id)
    .maybeSingle();

  if (!data) {
    notFound();
  }

  const typed = data as unknown as Business & {
    business_links?: BusinessLink[] | null;
    business_cards?: BusinessCard | BusinessCard[] | null;
  };
  const { business_links, business_cards, ...rest } = typed;
  const business: BusinessWithRelations = {
    ...rest,
    business_links: [...(business_links ?? [])].sort(
      (a, b) => a.display_order - b.display_order
    ),
    business_card: normalizeCard(business_cards),
  };

  return (
    <BusinessForm
      mode="edit"
      initialBusiness={business}
      siteUrl={getSiteUrl()}
    />
  );
}
