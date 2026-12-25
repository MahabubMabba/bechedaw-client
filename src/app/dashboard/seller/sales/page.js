"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MapPin, Package, Search, Truck, UserRound } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import Pagination from "@/components/pagination";
import ConfirmDialog from "@/components/confirm-dialog";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiFetch } from "@/lib/api";
import { ORDER_STATUS_OPTIONS, PAYMENT_STATUS_OPTIONS } from "@/lib/constants";
import {
  formatDate,
  formatDateTime,
  formatPrice,
  onImageError,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  resolveImage,
  statusLabel,
} from "@/lib/utils";

const STATUS_TABS = [
  { value: "all", label: "All orders" },
  ...ORDER_STATUS_OPTIONS.filter((option) => option.value !== "pending").map((option) => ({ value: option.value, label: option.label })),
];

function SalesSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="surface flex flex-col gap-4 p-4 sm:flex-row">
          <Skeleton className="size-20 shrink-0 rounded-[calc(var(--radius)-2px)]" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
          <Skeleton className="h-9 w-32 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function SellerSalesContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status");
  const [status, setStatus] = useState(STATUS_TABS.some((tab) => tab.value === initialStatus) ? initialStatus : "all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionTarget, setActionTarget] = useState(null);
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "8" });
      if (status !== "all") params.set("status", status);
      if (paymentStatus !== "all") params.set("paymentStatus", paymentStatus);
      if (search) params.set("search", search);
      const result = await apiFetch(`/api/seller/orders?${params.toString()}`);
      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Could not load your sales.");
    } finally {
      setLoading(false);
    }
  }, [page, status, paymentStatus, search]);

  useEffect(() => {
    load();
  }, [load]);

  function changeStatus(next) {
    setStatus(next);
    setPage(1);
  }

  function changePayment(next) {
    setPaymentStatus(next);
    setPage(1);
  }

  function submitSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function confirmAction() {
    if (!actionTarget) return;
    const nextStatus = actionTarget.action;
    setUpdating(true);
    try {
      const result = await apiFetch(`/api/seller/orders/${actionTarget.order.id}/status`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
      toast.success(result.message || (nextStatus === "shipped" ? "Order marked as shipped" : "Order marked as delivered"));
      setActionTarget(null);
      await load();
    } catch (requestError) {
      toast.error(requestError?.message || "Could not update this order");
      setActionTarget(null);
      await load();
    } finally {
      setUpdating(false);
    }
  }

  const orders = data?.items || [];
  const filtersActive = status !== "all" || paymentStatus !== "all" || Boolean(search);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Selling"
        title="Sales & orders"
        description="Orders buyers have placed for your listings. Mark paid orders as shipped, then as delivered once they're on their way or handed over."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/seller/payments">View payments</Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-4">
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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <form onSubmit={submitSearch} role="search" className="flex flex-1 items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by item, buyer name, email or order ID…"
                aria-label="Search sales"
                className="pl-10"
              />
            </div>
            <Button type="submit" variant="outline">
              Search
            </Button>
          </form>
          <div className="flex items-center gap-2">
            <label htmlFor="sales-payment-filter" className="whitespace-nowrap text-xs font-medium text-muted-foreground">
              Payment
            </label>
            <Select
              id="sales-payment-filter"
              value={paymentStatus}
              onChange={(event) => changePayment(event.target.value)}
              className="w-40"
            >
              <option value="all">All payments</option>
              {PAYMENT_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      {error ? (
        <ErrorState title="Could not load sales" message={error} onRetry={load} />
      ) : loading ? (
        <SalesSkeleton />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title={filtersActive ? "No orders match these filters" : "No orders yet"}
          description={
            filtersActive
              ? "Try a different status, payment filter or search term."
              : "When a buyer starts checkout for one of your listings, the order will show up here — first as pending, then confirmed once Stripe payment is verified."
          }
          action={
            filtersActive ? (
              <Button
                variant="outline"
                onClick={() => {
                  changeStatus("all");
                  changePayment("all");
                  setSearch("");
                  setSearchInput("");
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button asChild>
                <Link href="/dashboard/seller/listings">View my listings</Link>
              </Button>
            )
          }
        />
      ) : (
        <ul className="space-y-4">
          {orders.map((order) => {
            const canShip = order.status === "confirmed" && order.paymentStatus === "paid";
            const canDeliver = order.status === "shipped" && order.paymentStatus === "paid";
            const address = order.shippingAddress || {};
            const buyer = order.buyer || {};
            return (
              <li key={order.id} className="surface overflow-hidden">
                <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:gap-6">
                  {/* Item + order */}
                  <div className="flex min-w-0 flex-1 gap-4">
                    <img
                      src={resolveImage(order.listing?.image)}
                      alt=""
                      onError={onImageError()}
                      className="size-20 shrink-0 rounded-[calc(var(--radius)-2px)] border border-border object-cover sm:size-24"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-muted-foreground">{order.orderNumber}</span>
                        <span className="text-xs text-muted-foreground">· Placed {formatDate(order.createdAt)}</span>
                      </div>
                      <p className="mt-0.5 truncate font-display text-lg font-semibold leading-snug text-foreground" title={order.listing?.title}>
                        {order.listing?.title}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={order.status} label={statusLabel(order.status, ORDER_STATUS_LABELS)} />
                        <StatusBadge status={order.paymentStatus} label={statusLabel(order.paymentStatus, PAYMENT_STATUS_LABELS)} />
                        {order.review ? <StatusBadge status="approved" label={`Reviewed ${order.review.rating}/5`} /> : null}
                      </div>
                      <p className="mt-2 font-display text-xl font-semibold">{formatPrice(order.amount)}</p>
                    </div>
                  </div>

                  {/* Buyer + shipping */}
                  <div className="grid min-w-0 flex-1 gap-4 rounded-[var(--radius)] border border-border bg-background/50 p-4 text-sm sm:grid-cols-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        <UserRound className="size-3.5" aria-hidden="true" /> Buyer
                      </p>
                      <p className="mt-1.5 truncate font-semibold text-foreground">{buyer.name || "Buyer"}</p>
                      {buyer.email ? (
                        <a href={`mailto:${buyer.email}`} className="mt-0.5 block truncate text-xs text-muted-foreground hover:text-primary">
                          {buyer.email}
                        </a>
                      ) : null}
                      {address.phone || buyer.phone ? (
                        <p className="mt-0.5 text-xs text-muted-foreground">Phone: {address.phone || buyer.phone}</p>
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        <MapPin className="size-3.5" aria-hidden="true" /> Deliver to
                      </p>
                      <p className="mt-1.5 font-semibold text-foreground">{address.fullName || buyer.name || "—"}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {address.address || "No address provided"}
                        {address.city ? `, ${address.city}` : ""}
                        {address.postalCode ? ` ${address.postalCode}` : ""}
                      </p>
                      {address.notes ? (
                        <p className="mt-1.5 rounded-[calc(var(--radius)-6px)] bg-secondary/70 px-2.5 py-1.5 text-xs text-muted-foreground text-pretty">
                          Note: {address.notes}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 flex-col gap-2 lg:w-48">
                    {canShip ? (
                      <Button onClick={() => setActionTarget({ order, action: "shipped" })} className="w-full">
                        <Truck aria-hidden="true" /> Mark as shipped
                      </Button>
                    ) : null}
                    {canDeliver ? (
                      <Button onClick={() => setActionTarget({ order, action: "delivered" })} className="w-full">
                        <CheckCircle2 aria-hidden="true" /> Mark as delivered
                      </Button>
                    ) : null}
                    {order.status === "confirmed" && order.paymentStatus === "paid" ? (
                      <p className="text-xs text-muted-foreground text-pretty">
                        Paid {formatDateTime(order.timeline?.paidAt)}. Ship the item, then mark it as shipped so the buyer can track it.
                      </p>
                    ) : null}
                    {order.status === "shipped" ? (
                      <p className="text-xs text-muted-foreground text-pretty">
                        Shipped {formatDateTime(order.timeline?.shippedAt)}. The buyer can also confirm delivery themselves from their order page.
                      </p>
                    ) : null}
                    {order.status === "delivered" ? (
                      <p className="text-xs text-muted-foreground text-pretty">Delivered {formatDateTime(order.timeline?.deliveredAt)}. This order is complete.</p>
                    ) : null}
                    {order.status === "pending" && order.paymentStatus === "unpaid" ? (
                      <p className="text-xs text-muted-foreground text-pretty">Waiting for the buyer to finish Stripe Checkout. Nothing to ship yet.</p>
                    ) : null}
                    {["cancelled", "refunded"].includes(order.status) ? (
                      <p className="text-xs text-muted-foreground text-pretty">
                        {order.status === "refunded"
                          ? `Refunded ${formatDateTime(order.timeline?.refundedAt)}. No action needed.`
                          : "This order was cancelled before payment. No action needed."}
                      </p>
                    ) : null}
                    {order.buyerId ? (
                      <Button asChild variant="ghost" size="sm" className="w-full">
                        <a href={`mailto:${buyer.email || ""}?subject=${encodeURIComponent(`Your Bechedaw order ${order.orderNumber}`)}`}>Contact buyer</a>
                      </Button>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !error && data?.pagination ? <Pagination pagination={data.pagination} onPageChange={setPage} /> : null}

      <ConfirmDialog
        open={Boolean(actionTarget)}
        onOpenChange={(open) => {
          if (!open && !updating) setActionTarget(null);
        }}
        title={actionTarget?.action === "shipped" ? "Mark this order as shipped?" : "Mark this order as delivered?"}
        description={
          actionTarget
            ? actionTarget.action === "shipped"
              ? `The buyer will be notified that "${actionTarget.order.listing?.title}" is on its way. Only mark it shipped once you have dispatched or handed over the item.`
              : `This tells the buyer "${actionTarget.order.listing?.title}" has been delivered. They can then confirm delivery and leave a review.`
            : ""
        }
        confirmLabel={actionTarget?.action === "shipped" ? "Yes, mark as shipped" : "Yes, mark as delivered"}
        onConfirm={confirmAction}
        loading={updating}
      />
    </div>
  );
}

export default function SellerSalesPage() {
  return (
    <Suspense fallback={<SalesSkeleton />}>
      <SellerSalesContent />
    </Suspense>
  );
}
