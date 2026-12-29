"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Loader2,
  MoreHorizontal,
  Pencil,
  PlusCircle,
  QrCode,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { BUSINESS_CATEGORIES } from "@/lib/constants";
import { formatDate, getPublicBusinessUrl } from "@/lib/utils";
import type { BusinessWithRelations } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { QrCodeModal } from "./qr-code-modal";

interface BusinessesTableProps {
  initialItems: BusinessWithRelations[];
  initialTotal: number;
  siteUrl: string;
}

const PAGE_SIZE = 10;

export function BusinessesTable({
  initialItems,
  initialTotal,
  siteUrl,
}: BusinessesTableProps) {
  const [items, setItems] = React.useState<BusinessWithRelations[]>(initialItems);
  const [total, setTotal] = React.useState(initialTotal);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(
    Math.max(1, Math.ceil(initialTotal / PAGE_SIZE))
  );
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const [loading, setLoading] = React.useState(false);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [qrBusiness, setQrBusiness] = React.useState<BusinessWithRelations | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<BusinessWithRelations | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const isFirstMount = React.useRef(true);

  const fetchBusinesses = React.useCallback(
    async (opts: { page: number; search: string; category: string; status: string }) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(opts.page),
          limit: String(PAGE_SIZE),
        });
        if (opts.search.trim()) params.set("search", opts.search.trim());
        if (opts.category !== "all") params.set("category", opts.category);
        if (opts.status !== "all") params.set("status", opts.status);

        const res = await fetch(`/api/admin/businesses?${params.toString()}`);
        const payload = (await res.json()) as {
          success: boolean;
          data?: {
            items: BusinessWithRelations[];
            pagination: {
              page: number;
              limit: number;
              total: number;
              totalPages: number;
            };
          };
          error?: string;
        };

        if (!res.ok || !payload.success || !payload.data) {
          throw new Error(payload.error ?? "Failed to load businesses.");
        }

        setItems(payload.data.items);
        setTotal(payload.data.pagination.total);
        setPage(payload.data.pagination.page);
        setTotalPages(payload.data.pagination.totalPages);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load businesses.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Debounce search/filter changes
  React.useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    const timer = setTimeout(() => {
      void fetchBusinesses({ page: 1, search, category, status });
    }, 280);
    return () => clearTimeout(timer);
  }, [search, category, status, fetchBusinesses]);

  async function handleToggleActive(biz: BusinessWithRelations) {
    const nextValue = !biz.is_active;
    setTogglingId(biz.id);
    try {
      const res = await fetch(`/api/admin/businesses/${biz.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: nextValue }),
      });
      const payload = (await res.json()) as {
        success: boolean;
        error?: string;
      };
      if (!res.ok || !payload.success) {
        throw new Error(payload.error ?? "Failed to update status.");
      }
      setItems((prev) =>
        prev.map((item) =>
          item.id === biz.id ? { ...item, is_active: nextValue } : item
        )
      );
      toast.success(
        `${biz.business_name} is now ${nextValue ? "active" : "inactive"}.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleCopyUrl(biz: BusinessWithRelations) {
    const url =
      biz.business_card?.public_url ||
      getPublicBusinessUrl(biz.slug, { siteUrl });
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(biz.id);
      toast.success("Public URL copied.");
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      toast.error("Failed to copy URL.");
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/businesses/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const payload = (await res.json()) as {
        success: boolean;
        error?: string;
      };
      if (!res.ok || !payload.success) {
        throw new Error(payload.error ?? "Failed to delete business.");
      }
      toast.success(`${deleteTarget.business_name} deleted.`);
      setDeleteTarget(null);
      await fetchBusinesses({ page, search, category, status });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete business.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <Card className="p-3 sm:p-4">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by business name, slug, or city..."
              className="min-h-[40px] pl-9 text-base sm:text-sm"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="min-h-[40px] w-full text-base sm:w-[180px] sm:text-sm">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {BUSINESS_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="min-h-[40px] w-full text-base sm:w-[140px] sm:text-sm">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Table / Mobile Cards */}
      <Card className="overflow-hidden">
        {loading && (
          <div className="flex items-center justify-center gap-2 border-b border-border bg-muted/30 py-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Refreshing businesses...
          </div>
        )}

        {/* Dedicated Mobile Card View */}
        <div className="divide-y divide-border md:hidden">
          {items.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <div className="mx-auto flex max-w-sm flex-col items-center gap-2.5">
                <p className="text-sm font-medium text-foreground">
                  No businesses found
                </p>
                <p className="text-xs text-muted-foreground">
                  {search || category !== "all" || status !== "all"
                    ? "Try adjusting your search or filter criteria."
                    : "Create your first NFC/QR digital business card page to get started."}
                </p>
                {!search && category === "all" && status === "all" && (
                  <Button asChild size="sm" className="mt-1 min-h-[40px]">
                    <Link href="/admin/businesses/new">
                      <PlusCircle className="h-3.5 w-3.5" />
                      Add Business
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          ) : (
            items.map((biz) => {
              const enabledLinksCount = biz.business_links.filter(
                (l) => l.is_enabled
              ).length;
              const nfcStatus = biz.business_card?.nfc_status ?? "ready";
              return (
                <div key={biz.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border text-xs font-semibold"
                        style={{
                          backgroundColor: biz.secondary_color,
                          color: biz.primary_color,
                        }}
                      >
                        {biz.logo_url ? (
                          <img
                            src={biz.logo_url}
                            alt={biz.business_name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          biz.business_name.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/admin/businesses/${biz.id}`}
                          className="block truncate text-sm font-semibold text-foreground hover:text-primary"
                        >
                          {biz.business_name}
                        </Link>
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                          /{biz.slug}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 pt-0.5">
                      <Switch
                        checked={biz.is_active}
                        disabled={togglingId === biz.id}
                        onCheckedChange={() => void handleToggleActive(biz)}
                        aria-label={`Toggle active status for ${biz.business_name}`}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Badge variant="secondary">{biz.category}</Badge>
                    <Badge
                      variant={
                        nfcStatus === "active"
                          ? "success"
                          : nfcStatus === "disabled"
                            ? "destructive"
                            : nfcStatus === "programmed"
                              ? "default"
                              : "outline"
                      }
                      className="capitalize"
                    >
                      NFC: {nfcStatus}
                    </Badge>
                    <span className="px-1">{enabledLinksCount} links</span>
                    {biz.city && <span>• {biz.city}</span>}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button asChild size="sm" className="min-h-[40px] w-full">
                      <Link href={`/admin/businesses/${biz.id}`}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="min-h-[40px] w-full"
                    >
                      <a
                        href={`/${encodeURIComponent(biz.slug)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Live
                      </a>
                    </Button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-[40px] px-2 text-xs"
                      onClick={() => void handleCopyUrl(biz)}
                    >
                      {copiedId === biz.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      Copy
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-[40px] px-2 text-xs"
                      onClick={() => setQrBusiness(biz)}
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      QR
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-[40px] px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setDeleteTarget(biz)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Business</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>City</TableHead>
              <TableHead>Links</TableHead>
              <TableHead>NFC Card</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-12 text-center">
                  <div className="mx-auto flex max-w-sm flex-col items-center gap-2.5">
                    <p className="text-sm font-medium text-foreground">
                      No businesses found
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {search || category !== "all" || status !== "all"
                        ? "Try adjusting your search or filter criteria."
                        : "Create your first NFC/QR digital business card page to get started."}
                    </p>
                    {!search && category === "all" && status === "all" && (
                      <Button asChild size="sm" className="mt-1">
                        <Link href="/admin/businesses/new">
                          <PlusCircle className="h-3.5 w-3.5" />
                          Add Business
                        </Link>
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              items.map((biz) => {
                const enabledLinksCount = biz.business_links.filter(
                  (l) => l.is_enabled
                ).length;
                const nfcStatus = biz.business_card?.nfc_status ?? "ready";
                return (
                  <TableRow key={biz.id}>
                    <TableCell>
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border text-xs font-semibold"
                          style={{
                            backgroundColor: biz.secondary_color,
                            color: biz.primary_color,
                          }}
                        >
                          {biz.logo_url ? (
                            <img
                              src={biz.logo_url}
                              alt={biz.business_name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            biz.business_name.slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/businesses/${biz.id}`}
                            className="block truncate font-medium text-foreground hover:text-primary hover:underline"
                          >
                            {biz.business_name}
                          </Link>
                          <p className="truncate font-mono text-[11px] text-muted-foreground">
                            /{biz.slug}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{biz.category}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {biz.city || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {enabledLinksCount} active
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          nfcStatus === "active"
                            ? "success"
                            : nfcStatus === "disabled"
                              ? "destructive"
                              : nfcStatus === "programmed"
                                ? "default"
                                : "outline"
                        }
                        className="capitalize"
                      >
                        {nfcStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={biz.is_active}
                          disabled={togglingId === biz.id}
                          onCheckedChange={() => void handleToggleActive(biz)}
                          aria-label={`Toggle active status for ${biz.business_name}`}
                        />
                        <span className="text-xs text-muted-foreground">
                          {biz.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(biz.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="Copy public URL"
                          onClick={() => void handleCopyUrl(biz)}
                        >
                          {copiedId === biz.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="QR Code & NFC"
                          onClick={() => setQrBusiness(biz)}
                        >
                          <QrCode className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          asChild
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="Open Public Page"
                        >
                          <a
                            href={`/${encodeURIComponent(biz.slug)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label="More actions"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/admin/businesses/${biz.id}`}>
                                <Pencil className="mr-2 h-3.5 w-3.5" />
                                Edit Business
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setQrBusiness(biz)}>
                              <QrCode className="mr-2 h-3.5 w-3.5" />
                              QR Code &amp; NFC
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => void handleCopyUrl(biz)}>
                              <Copy className="mr-2 h-3.5 w-3.5" />
                              Copy Public URL
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                              onClick={() => setDeleteTarget(biz)}
                            >
                              <Trash2 className="mr-2 h-3.5 w-3.5" />
                              Delete Business
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 text-center text-xs text-muted-foreground sm:flex-row sm:text-left">
          <p>
            Showing <span className="font-medium text-foreground">{items.length}</span> of{" "}
            <span className="font-medium text-foreground">{total}</span> businesses
          </p>
          <div className="flex w-full items-center justify-center gap-2 sm:w-auto sm:justify-end">
            <Button
              variant="outline"
              size="sm"
              className="min-h-[40px] sm:min-h-[34px]"
              disabled={page <= 1 || loading}
              onClick={() =>
                void fetchBusinesses({ page: page - 1, search, category, status })
              }
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </Button>
            <span className="min-w-[82px] text-center px-1 tabular-nums">
              Page {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="min-h-[40px] sm:min-h-[34px]"
              disabled={page >= totalPages || loading}
              onClick={() =>
                void fetchBusinesses({ page: page + 1, search, category, status })
              }
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      <QrCodeModal
        open={Boolean(qrBusiness)}
        onOpenChange={(open) => {
          if (!open) setQrBusiness(null);
        }}
        business={qrBusiness}
        siteUrl={siteUrl}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="max-w-[calc(100vw-2rem)] max-h-[90dvh] overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete business?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-semibold text-foreground">
                {deleteTarget?.business_name}
              </span>{" "}
              along with its links, NFC card record, and analytics events. Any
              printed QR codes or encoded NFC cards pointing to{" "}
              <span className="font-mono">/{deleteTarget?.slug}</span> will stop
              working.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleConfirmDelete();
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete permanently"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
