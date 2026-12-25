"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Wallet } from "lucide-react";
import PageHeader from "@/components/page-header";
import Pagination from "@/components/pagination";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { TBody, TD, TH, THead, TR, Table, TableWrapper } from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import { formatDate, formatPrice, ORDER_STATUS_LABELS, statusLabel } from "@/lib/utils";

const PAYMENT_LABELS = { pending: "Pending", paid: "Paid", failed: "Failed", refunded: "Refunded" };

export default function SellerPaymentsPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch(`/api/seller/payments?page=${page}&limit=10`);
      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Could not load your payments.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const items = data?.items || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Selling"
        title="Payments & payouts"
        description="A record of every Stripe payment tied to your listings. Only payments with a “Paid” status count toward your revenue."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/seller/sales">View sales &amp; orders</Link>
          </Button>
        }
      />

      <div className="surface flex flex-col gap-2 border-accent/35 bg-accent-soft/40 p-4 text-sm text-foreground/85 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-pretty">
          <span className="font-semibold">How payments work:</span> buyers pay through Stripe Checkout. When Stripe confirms a payment, the order
          becomes confirmed and the amount is recorded here. Refunded payments are handled by an admin and shown with a “Refunded” status.
        </p>
      </div>

      {error ? (
        <ErrorState title="Could not load payments" message={error} onRetry={load} />
      ) : loading ? (
        <div className="surface space-y-3 p-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No payments yet"
          description="Once a buyer pays for one of your listings through Stripe Checkout, the payment will be listed here with its order and buyer details."
          action={
            <Button asChild>
              <Link href="/dashboard/seller/listings">View my listings</Link>
            </Button>
          }
        />
      ) : (
        <>
          <TableWrapper>
            <Table>
              <THead>
                <TR>
                  <TH>Date</TH>
                  <TH>Order</TH>
                  <TH>Buyer</TH>
                  <TH>Amount</TH>
                  <TH>Order status</TH>
                  <TH>Payment status</TH>
                  <TH>Stripe reference</TH>
                </TR>
              </THead>
              <TBody>
                {items.map((payment) => (
                  <TR key={payment.id}>
                    <TD className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(payment.createdAt)}</TD>
                    <TD className="min-w-[14rem]">
                      <p className="font-semibold text-foreground">{payment.order?.listingTitle || "Listing"}</p>
                      <p className="text-xs text-muted-foreground">{payment.order?.orderNumber || "Order"}</p>
                    </TD>
                    <TD className="whitespace-nowrap">{payment.order?.buyerName || "Buyer"}</TD>
                    <TD className="whitespace-nowrap font-semibold">{formatPrice(payment.amount)}</TD>
                    <TD>
                      {payment.order?.orderStatus ? (
                        <StatusBadge
                          status={payment.order.orderStatus}
                          label={statusLabel(payment.order.orderStatus, ORDER_STATUS_LABELS)}
                        />
                      ) : (
                        "—"
                      )}
                    </TD>
                    <TD>
                      <StatusBadge status={payment.status} label={PAYMENT_LABELS[payment.status] || payment.status} />
                    </TD>
                    <TD className="max-w-[13rem]">
                      <span
                        className="block truncate font-mono text-xs text-muted-foreground"
                        title={payment.paymentIntentId || payment.transactionId || ""}
                      >
                        {payment.paymentIntentId || payment.transactionId || "—"}
                      </span>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </TableWrapper>
          {data?.pagination ? <Pagination pagination={data.pagination} onPageChange={setPage} /> : null}
        </>
      )}
    </div>
  );
}
