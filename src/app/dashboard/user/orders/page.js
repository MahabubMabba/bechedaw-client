"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CreditCard, Package, ShoppingBag, XCircle } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import Pagination from "@/components/pagination";
import ConfirmDialog from "@/components/confirm-dialog";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiFetch } from "@/lib/api";
import { formatDate, formatPrice, onImageError, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, resolveImage, statusLabel } from "@/lib/utils";

const STATUS_TABS = [
  { value: "all", label: "All orders" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

function OrderRowSkeleton() {
  return (
    <div className="surface flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
      <Skeleton className="size-20 shrink-0 rounded-[calc(var(--radius)-2px)]" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="h-9 w-28 rounded-full" />
    </div>
  );
}

export default function BuyerOrdersPage() {
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "8" });
      if (status !== "all") params.set("status", status);
      const result = await apiFetch(`/api/orders?${params.toString()}`);
      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Could not load your orders.");
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    load();
  }, [load]);

  function changeStatus(next) {
    setStatus(next);
    setPage(1);
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await apiFetch(`/api/orders/${cancelTarget.id}/cancel`, { method: "POST" });
      toast.success("Order cancelled", { description: "No payment was taken for this order." });
      setCancelTarget(null);
      await load();
    } catch (requestError) {
      toast.error(requestError?.message || "Could not cancel this order");
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  }

  const orders = data?.items || [];
  const pagination = data?.pagination || null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Buying"
        title="My orders"
        description="Follow every order from payment to delivery. Confirm delivery once your item arrives to unlock your review."
        actions={
          <Button asChild variant="outline">
            <Link href="/listings">
              <ShoppingBag aria-hidden="true" /> Continue shopping
            </Link>
          </Button>
        }
      />

      <div className="overflow-x-auto pb-1">
        <Tabs value={status} onValueChange={changeStatus}>
          <TabsList>
            {STATUS_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {error ? (
        <ErrorState title="Could not load orders" message={error} onRetry={load} />
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <OrderRowSkeleton key={index} />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title={status === "all" ? "You haven't placed any orders yet" : `No ${status} orders`}
          description={
            status === "all"
              ? "Approved, available listings you buy will appear here with their payment and delivery status."
              : "Try another status filter, or browse the marketplace for something good."
          }
          action={
            status === "all" ? (
              <Button asChild>
                <Link href="/listings">Browse listings</Link>
              </Button>
            ) : (
              <Button variant="outline" onClick={() => changeStatus("all")}>
                View all orders
              </Button>
            )
          }
        />
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => {
            const canPay = order.status === "pending" && order.paymentStatus === "unpaid";
            const canCancel = canPay;
            return (
              <li key={order.id} className="surface flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-5">
                <Link href={`/dashboard/user/orders/${order.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                  <img
                    src={resolveImage(order.listing?.image)}
                    alt=""
                    onError={onImageError()}
                    className="size-20 shrink-0 rounded-[calc(var(--radius)-2px)] border border-border object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-semibold leading-snug text-foreground">{order.listing?.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {order.orderNumber} · Placed {formatDate(order.createdAt)}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={order.status} label={statusLabel(order.status, ORDER_STATUS_LABELS)} />
                      <StatusBadge status={order.paymentStatus} label={statusLabel(order.paymentStatus, PAYMENT_STATUS_LABELS)} />
                      {order.review ? <StatusBadge status="approved" label="Reviewed" /> : null}
                    </div>
                  </div>
                </Link>

                <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
                  <p className="font-display text-xl font-semibold sm:text-right">{formatPrice(order.amount)}</p>
                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    {canPay ? (
                      <Button asChild size="sm">
                        <Link href={`/checkout/${order.listingId}`}>
                          <CreditCard aria-hidden="true" /> Complete payment
                        </Link>
                      </Button>
                    ) : null}
                    <Button asChild size="sm" variant={canPay ? "outline" : "default"}>
                      <Link href={`/dashboard/user/orders/${order.id}`}>View details</Link>
                    </Button>
                    {canCancel ? (
                      <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-destructive" onClick={() => setCancelTarget(order)}>
                        <XCircle aria-hidden="true" /> Cancel
                      </Button>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !error && pagination ? <Pagination pagination={pagination} onPageChange={setPage} /> : null}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        title="Cancel this order?"
        description={
          cancelTarget
            ? `Order ${cancelTarget.orderNumber} for "${cancelTarget.listing?.title}" has not been paid. Cancelling it will expire the checkout link and you won't be charged.`
            : ""
        }
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        onConfirm={confirmCancel}
        loading={cancelling}
      />
    </div>
  );
}
