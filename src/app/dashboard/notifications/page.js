"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BadgeCheck,
  Bell,
  BellOff,
  CheckCheck,
  ChevronRight,
  Package,
  RotateCcw,
  Star,
  Store,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import Pagination from "@/components/pagination";
import ConfirmDialog from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiFetch } from "@/lib/api";
import { cn, formatDateTime, timeAgo } from "@/lib/utils";

const ICONS = {
  payment_confirmed: Package,
  order_created: Package,
  order_shipped: Package,
  order_delivered: Package,
  order_cancelled: AlertTriangle,
  payment_refunded: RotateCcw,
  order_refunded: RotateCcw,
  listing_approved: BadgeCheck,
  listing_rejected: AlertTriangle,
  listing_featured: Star,
  listing_removed: AlertTriangle,
  listing_submitted: Store,
  seller_application_approved: Store,
  seller_application_rejected: AlertTriangle,
  seller_application_submitted: Store,
  seller_promoted: Store,
  review_received: Star,
  review_removed: AlertTriangle,
  account_suspended: AlertTriangle,
  account_reinstated: BadgeCheck,
};

const TONES = {
  positive: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-destructive/12 text-destructive",
  neutral: "bg-accent-soft text-primary",
};

function iconTone(type = "") {
  if (/(approved|confirmed|delivered|reinstated|promoted|featured|received)/.test(type)) return "positive";
  if (/(refunded|refund)/.test(type)) return "neutral";
  if (/(rejected|removed|suspended|cancelled)/.test(type)) return "danger";
  if (/(pending|submitted|shipped|created)/.test(type)) return "neutral";
  return "neutral";
}

function notifyBellRefresh() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("bechedaw:notifications-refresh"));
}

export default function NotificationsPage() {
  const router = useRouter();
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [markingAll, setMarkingAll] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (tab === "unread") params.set("unreadOnly", "true");
      const result = await apiFetch(`/api/notifications?${params.toString()}`);
      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, [page, tab]);

  useEffect(() => {
    load();
  }, [load]);

  function changeTab(next) {
    setTab(next);
    setPage(1);
  }

  async function markRead(item, { silent = false } = {}) {
    if (item.isRead) return;
    setBusyId(item.id);
    try {
      await apiFetch(`/api/notifications/${item.id}/read`, { method: "PATCH" });
      setData((prev) =>
        prev
          ? {
              ...prev,
              unreadCount: Math.max(0, (prev.unreadCount || 1) - 1),
              items: prev.items.map((entry) => (entry.id === item.id ? { ...entry, isRead: true } : entry)),
            }
          : prev
      );
      notifyBellRefresh();
      if (!silent) toast.success("Marked as read");
    } catch (requestError) {
      if (!silent) toast.error(requestError?.message || "Could not mark as read");
    } finally {
      setBusyId("");
    }
  }

  async function openNotification(item) {
    if (!item.isRead) await markRead(item, { silent: true });
    router.push(item.link || "/dashboard");
  }

  async function markAllRead() {
    setMarkingAll(true);
    try {
      const result = await apiFetch("/api/notifications/read-all", { method: "POST" });
      toast.success(result.modifiedCount ? "All notifications marked as read" : "You're all caught up");
      notifyBellRefresh();
      await load();
    } catch (requestError) {
      toast.error(requestError?.message || "Could not update notifications");
    } finally {
      setMarkingAll(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/notifications/${deleteTarget.id}`, { method: "DELETE" });
      toast.success("Notification removed");
      setDeleteTarget(null);
      notifyBellRefresh();
      if (data?.items?.length === 1 && page > 1) setPage((value) => value - 1);
      else await load();
    } catch (requestError) {
      toast.error(requestError?.message || "Could not remove notification");
    } finally {
      setDeleting(false);
    }
  }

  const items = data?.items || [];
  const unreadCount = data?.unreadCount || 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Order updates, listing moderation decisions, application results and payment receipts — all in one place."
        actions={
          <>
            <Button variant="outline" onClick={markAllRead} disabled={markingAll || unreadCount === 0 || loading}>
              <CheckCheck aria-hidden="true" />
              {markingAll ? "Marking…" : "Mark all as read"}
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={changeTab}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="unread">
              Unread{unreadCount > 0 ? <span className="ml-1.5 rounded-full bg-destructive px-1.5 text-[10px] font-bold text-white">{unreadCount > 99 ? "99+" : unreadCount}</span> : null}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {data?.pagination ? `${data.pagination.total} notification${data.pagination.total === 1 ? "" : "s"}` : ""}
        </p>
      </div>

      {error ? (
        <ErrorState title="Could not load notifications" message={error} onRetry={load} />
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="surface flex items-start gap-4 p-4">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title={tab === "unread" ? "No unread notifications" : "No notifications yet"}
          description={
            tab === "unread"
              ? "You're all caught up. Switch to All to see earlier notifications."
              : "When an order is paid, a listing is reviewed or your application is decided, you'll hear about it here."
          }
          action={
            tab === "unread" ? (
              <Button variant="outline" onClick={() => changeTab("all")}>
                View all notifications
              </Button>
            ) : null
          }
        />
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const Icon = ICONS[item.type] || Bell;
            const tone = iconTone(item.type);
            return (
              <li
                key={item.id}
                className={cn(
                  "surface relative flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-start sm:gap-4",
                  !item.isRead && "border-accent/50 bg-accent-soft/25"
                )}
              >
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", TONES[tone])}>
                  <Icon className="size-[18px]" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-base font-semibold leading-snug text-foreground">{item.title}</p>
                    {!item.isRead ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
                        New
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground text-pretty">{item.message}</p>
                  <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground" title={formatDateTime(item.createdAt)}>
                    {timeAgo(item.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-stretch">
                  <Button size="sm" variant={item.isRead ? "outline" : "default"} onClick={() => openNotification(item)} disabled={busyId === item.id}>
                    Open
                    <ChevronRight aria-hidden="true" />
                  </Button>
                  {!item.isRead ? (
                    <Button size="sm" variant="ghost" onClick={() => markRead(item)} disabled={busyId === item.id}>
                      {busyId === item.id ? "Saving…" : "Mark read"}
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDeleteTarget(item)}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={`Delete notification: ${item.title}`}
                  >
                    <Trash2 aria-hidden="true" />
                    <span className="sm:sr-only">Delete</span>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !error && data?.pagination ? <Pagination pagination={data.pagination} onPageChange={setPage} /> : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Remove this notification?"
        description={deleteTarget ? `"${deleteTarget.title}" will be removed from your inbox. This cannot be undone.` : ""}
        confirmLabel="Remove"
        onConfirm={confirmDelete}
        loading={deleting}
      />
    </div>
  );
}
