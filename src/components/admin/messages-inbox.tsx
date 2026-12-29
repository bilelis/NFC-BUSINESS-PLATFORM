"use client";

import * as React from "react";
import { Archive, CheckCircle2, Inbox, Loader2, Mail, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";
import type { ContactMessage, ContactMessageStatus } from "@/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface MessagesInboxProps {
  initialMessages: ContactMessage[];
}

const STATUS_BADGE = {
  new: "default",
  read: "success",
  archived: "secondary",
} as const;

export function MessagesInbox({ initialMessages }: MessagesInboxProps) {
  const [messages, setMessages] = React.useState<ContactMessage[]>(initialMessages);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function updateStatus(id: string, status: ContactMessageStatus) {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_message_status",
          id,
          status,
        }),
      });
      const payload = (await res.json()) as {
        success: boolean;
        error?: string;
      };
      if (!res.ok || !payload.success) {
        throw new Error(payload.error ?? "Failed to update message.");
      }
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status } : m))
      );
      toast.success(`Message marked as ${status}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update message.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteMessage(id: string) {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_message",
          id,
        }),
      });
      const payload = (await res.json()) as {
        success: boolean;
        error?: string;
      };
      if (!res.ok || !payload.success) {
        throw new Error(payload.error ?? "Failed to delete message.");
      }
      setMessages((prev) => prev.filter((m) => m.id !== id));
      toast.success("Message deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete message.");
    } finally {
      setBusyId(null);
    }
  }

  const unreadCount = messages.filter((m) => m.status === "new").length;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Inbox className="h-5 w-5 text-primary" />
              Contact Messages
              {unreadCount > 0 && <Badge>{unreadCount} new</Badge>}
            </CardTitle>
            <CardDescription>
              Inquiries submitted through the public marketing contact form.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-12 text-center">
            <p className="text-sm font-medium text-foreground">No messages yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              New inquiries from prospective businesses will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => {
              const isBusy = busyId === msg.id;
              return (
                <div
                  key={msg.id}
                  className="min-w-0 space-y-3 rounded-xl border border-border bg-muted/20 p-3.5 sm:p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="break-words text-sm font-semibold">{msg.name}</p>
                        <Badge
                          variant={STATUS_BADGE[msg.status]}
                          className="capitalize text-[10px]"
                        >
                          {msg.status}
                        </Badge>
                        {msg.business_type && (
                          <Badge variant="outline" className="text-[10px]">
                            {msg.business_type}
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <a
                          href={`mailto:${msg.email}`}
                          className="inline-flex min-w-0 items-center gap-1 break-all hover:text-foreground"
                        >
                          <Mail className="h-3 w-3 shrink-0" />
                          <span className="break-all">{msg.email}</span>
                        </a>
                        {msg.phone && (
                          <a
                            href={`tel:${msg.phone}`}
                            className="inline-flex items-center gap-1 break-all hover:text-foreground"
                          >
                            <Phone className="h-3 w-3 shrink-0" />
                            <span>{msg.phone}</span>
                          </a>
                        )}
                        <span className="shrink-0">{formatDate(msg.created_at)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {msg.status !== "read" && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="min-h-[40px] flex-1 sm:min-h-[34px] sm:flex-none"
                          disabled={isBusy}
                          onClick={() => void updateStatus(msg.id, "read")}
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Mark Read
                        </Button>
                      )}
                      {msg.status !== "archived" && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="min-h-[40px] flex-1 sm:min-h-[34px] sm:flex-none"
                          disabled={isBusy}
                          onClick={() => void updateStatus(msg.id, "archived")}
                        >
                          <Archive className="h-3.5 w-3.5" />
                          Archive
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive sm:h-8 sm:w-8"
                        disabled={isBusy}
                        onClick={() => void deleteMessage(msg.id)}
                        aria-label="Delete message"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <p className="whitespace-pre-wrap break-words rounded-lg border border-border/60 bg-background/60 p-3 text-sm leading-relaxed text-foreground">
                    {msg.message}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
