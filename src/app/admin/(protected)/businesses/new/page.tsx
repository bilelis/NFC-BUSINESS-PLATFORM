import { getSiteUrl } from "@/lib/env";
import { BusinessForm } from "@/components/admin/business-form";

export const dynamic = "force-dynamic";

export default function NewBusinessPage() {
  return <BusinessForm mode="create" siteUrl={getSiteUrl()} />;
}
