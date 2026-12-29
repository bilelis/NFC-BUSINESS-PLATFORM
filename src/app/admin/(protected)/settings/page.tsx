import { requireSuperAdmin } from "@/lib/supabase/admin";
import { SettingsForm } from "@/components/admin/settings-form";
import { MessagesInbox } from "@/components/admin/messages-inbox";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const auth = await requireSuperAdmin();
  if (!auth.ok) {
    return null;
  }

  const [settingsRes, messagesRes] = await Promise.all([
    auth.supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    auth.supabase
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings &amp; Inbox</h1>
        <p className="text-sm text-muted-foreground">
          Configure global branding, pricing plans, and manage inbound contact inquiries.
        </p>
      </div>

      <SettingsForm initialSettings={settingsRes.data ?? null} />
      <MessagesInbox initialMessages={messagesRes.data ?? []} />
    </div>
  );
}
