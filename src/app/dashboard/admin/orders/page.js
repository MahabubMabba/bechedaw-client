"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Eye, Package, RefreshCw, RotateCcw, Search } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import Pagination from "@/components/pagination";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { TBody, TD, TH, THead, TR, Table, TableWrapper } from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import { ORDER_STATUS_OPTIONS, PAYMENT_STATUS_OPTIONS } from "@/lib/constants";
import {
  formatDate,
  formatDateTime,
  formatPrice,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  statusLabel,
} from "@/lib/utils";

function AdminOrdersSkeleton() {
  return (
    <div className="surface space-y-3 p-5">
      {Array.from({ length: 6 }).map((_, index) => (
        <Skeleton key={index} className="h-14 w-full" />
      ))}
    </div>
  );
}

function AdminOrdersContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState(searchParams.get("status") || "all");
  const [paymentStatus, setPaymentStatus] = useState(searchParams.get("paymentStatus") || "all");
  const [searchInput, setSearchInput] = useState(searchParams.get("search") || "");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [page, setPage] = useState(1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [detailOrder, setDetailOrder] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundReason, setRefundReason] = useState("");
  const [refunding, setRefunding] = useState(false);

  const fetchOrders = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: "12" });
      if (status !== "all") params.set("status", status);
      if (paymentStatus !== "all") params.set("paymentStatus", paymentStatus);
      if (search) params.set("search", search);
      const result = await apiFetch(`/api/admin/orders?${params.toString()}`);
      setData(result);
      setError("");
    } catch (requestError) {
      setError(requestError?.message || "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [page, status, paymentStatus, search]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  function refreshOrders() {
    setLoading(true);
    fetchOrders();
  }

  function submitSearch(event) {
    event.preventDefault();
    setLoading(true);
    setPage(1);
    setSearch(searchInput.trim());
  }

  function handleStatusChange(next) {
    setLoading(true);
    setStatus(next);
    setPage(1);
  }

  function handlePaymentChange(next) {
    setLoading(true);
    setPaymentStatus(next);
    setPage(1);
  }

  function clearFilters() {
    setLoading(true);
    setStatus("all");
    setPaymentStatus("all");
    setSearch("");
    setSearchInput("");
    setPage(1);
  }

  async function submitRefund(event) {
    event.preventDefault();
    if (!refundTarget) return;

    setRefunding(true);
    try {
      const result = await apiFetch(`/api/admin/orders/${refundTarget.id}/refund`, {
        method: "PATCH",
        body: { reason: refundReason.trim() || "Refund issued by admin" },
      });
      toast.success(result.message || "Refund issued successfully");
      setRefundTarget(null);
      setRefundReason("");
      setDetailOrder(null);
      await fetchOrders();
    } catch (refundError) {
      toast.error(refundError?.message || "Could not refund this order");
    } finally {
      setRefunding(false);
    }
  }

  const orders = data?.items || [];
  const filtersActive = status !== "all" || paymentStatus !== "all" || Boolean(search);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Orders"
        description="Inspect every order placed across Bechedaw and issue Stripe refunds when needed."
        actions={
          <Button variant="outline" onClick={refreshOrders} disabled={loading}>
            <RefreshCw className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Refresh
          </Button>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={submitSearch} role="search" className="flex flex-1 items-center gap-2 lg:max-w-md">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search order #, item, buyer or seller…"
              aria-label="Search orders"
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="outline">Search</Button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={status} onChange={(event) => handleStatusChange(event.target.value)} aria-label="Filter by order status" className="w-40">
            <option value="all">All statuses</option>
            {ORDER_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </Select>

          <Select value={paymentStatus} onChange={(event) => handlePaymentChange(event.target.value)} aria-label="Filter by payment status" className="w-40">
            <option value="all">All payments</option>
            {PAYMENT_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </Select>
        </div>
      </div>

      {error ? (
        <ErrorState title="Could not load orders" message={error} onRetry={refreshOrders} />
      ) : loading ? (
        <AdminOrdersSkeleton />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title={filtersActive ? "No orders match these filters" : "No orders yet"}
          description={filtersActive ? "Try clearing or adjusting your search filters." : "Orders placed by buyers will appear here."}
          action={filtersActive ? <Button variant="outline" onClick={clearFilters}>Clear filters</Button> : null}
        />
      ) : (
        <>
          <TableWrapper>
            <Table>
              <THead>
                <TR>
                  <TH>Order</TH>
                  <TH>Item</TH>
                  <TH>Buyer</TH>
                  <TH>Seller</TH>
                  <TH>Amount</TH>
                  <TH>Status</TH>
                  <TH>Payment</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {orders.map((order) => {
                  const canRefund = order.paymentStatus === "paid" && order.status !== "cancelled";
                  return (
                    <TR key={order.id}>
                      <TD className="whitespace-nowrap">
                        <p className="font-mono text-xs font-semibold text-foreground">{order.orderNumber}</p>
                        <p className="text-[11px] text-muted-foreground">{formatDate(order.createdAt)}</p>
                      </TD>
                      <TD className="max-w-[13rem]">
                        <p className="truncate font-medium text-foreground">{order.listing?.title || "Listing"}</p>
                      </TD>
                      <TD className="max-w-[10rem]">
                        <p className="truncate text-sm">{order.buyer?.name || "Buyer"}</p>
                        <p className="truncate text-xs text-muted-foreground">{order.buyer?.email || ""}</p>
                      </TD>
                      <TD className="max-w-[10rem]">
                        <p className="truncate text-sm">{order.seller?.name || "Seller"}</p>
                      </TD>
                      <TD className="whitespace-nowrap font-semibold">{formatPrice(order.amount)}</TD>
                      <TD>
                        <StatusBadge status={order.status} label={statusLabel(order.status, ORDER_STATUS_LABELS)} />
                      </TD>
                      <TD>
                        <StatusBadge status={order.paymentStatus} label={statusLabel(order.paymentStatus, PAYMENT_STATUS_LABELS)} />
                      </TD>
                      <TD>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setDetailOrder(order)}
                            aria-label={`View ${order.orderNumber}`}
                            title="View order details"
                          >
                            <Eye aria-hidden="true" />
                          </Button>
                          {canRefund ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setRefundTarget(order);
                                setRefundReason("");
                              }}
                              className="text-destructive hover:text-destructive"
                            >
                              <RotateCcw aria-hidden="true" />
                              Refund
                            </Button>
                          ) : null}
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </TableWrapper>
          {data?.pagination ? (
            <Pagination
              pagination={data.pagination}
              onPageChange={(nextPage) => {
                setLoading(true);
                setPage(nextPage);
              }}
            />
          ) : null}
        </>
      )}

      <Dialog open={Boolean(detailOrder)} onOpenChange={(open) => { if (!open) setDetailOrder(null); }}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{detailOrder?.orderNumber}</DialogTitle>
            <DialogDescription>
              Placed {detailOrder ? formatDateTime(detailOrder.createdAt) : ""}
            </DialogDescription>
          </DialogHeader>

          {detailOrder ? (
            <div className="space-y-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={detailOrder.status} label={statusLabel(detailOrder.status, ORDER_STATUS_LABELS)} />
                <StatusBadge status={detailOrder.paymentStatus} label={statusLabel(detailOrder.paymentStatus, PAYMENT_STATUS_LABELS)} />
                <span className="ml-auto font-display text-xl font-semibold">{formatPrice(detailOrder.amount)}</span>
              </div>

              <div className="rounded-[var(--radius)] border border-border bg-background/50 p-4 space-y-2">
                <p className="font-semibold text-foreground">{detailOrder.listing?.title}</p>
                <p className="text-xs text-muted-foreground">
                  Buyer: {detailOrder.buyer?.name || "—"} ({detailOrder.buyer?.email || "—"})
                </p>
                <p className="text-xs text-muted-foreground">
                  Seller: {detailOrder.seller?.name || "—"}
                </p>
              </div>

              {detailOrder.shippingAddress?.address ? (
                <div className="rounded-[var(--radius)] border border-border bg-background/50 p-4 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Shipping address</p>
                  <p className="font-medium">{detailOrder.shippingAddress.fullName}</p>
                  <p className="text-muted-foreground">{detailOrder.shippingAddress.address}</p>
                  <p className="text-muted-foreground">
                    {[detailOrder.shippingAddress.city, detailOrder.shippingAddress.postalCode].filter(Boolean).join(" ")}
                  </p>
                  <p className="text-muted-foreground">{detailOrder.shippingAddress.phone}</p>
                </div>
              ) : null}

              {detailOrder.payment?.transactionId ? (
                <p className="text-xs text-muted-foreground">
                  Stripe session: <span className="break-all font-mono text-foreground">{detailOrder.payment.transactionId}</span>
                </p>
              ) : null}

              <DialogFooter>
                {detailOrder.paymentStatus === "paid" && detailOrder.status !== "cancelled" ? (
                  <Button
                    variant="destructive"
                    onClick={() => {
                      setRefundTarget(detailOrder);
                      setRefundReason("");
                    }}
                  >
                    <RotateCcw aria-hidden="true" />
                    Issue refund
                  </Button>
                ) : null}
                <Button variant="outline" onClick={() => setDetailOrder(null)}>Close</Button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(refundTarget)}
        onOpenChange={(open) => {
          if (!open && !refunding) setRefundTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Refund {refundTarget?.orderNumber}?</DialogTitle>
            <DialogDescription>
              This calls Stripe to refund {refundTarget ? formatPrice(refundTarget.amount) : ""} to the buyer and makes the listing available again if it was marked sold.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submitRefund} className="space-y-4">
            <Field label="Reason (optional)" htmlFor="refund-reason">
              <Textarea
                id="refund-reason"
                value={refundReason}
                onChange={(event) => setRefundReason(event.target.value)}
                rows={3}
                maxLength={300}
                placeholder="e.g. Item was not available as described."
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRefundTarget(null)} disabled={refunding}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={refunding}>
                {refunding ? "Refunding…" : "Confirm refund"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<AdminOrdersSkeleton />}>
      <AdminOrdersContent />
    </Suspense>
  );
}
