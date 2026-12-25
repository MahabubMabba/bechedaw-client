"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Receipt } from "lucide-react";
import PageHeader from "@/components/page-header";
import Pagination from "@/components/pagination";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { TBody, TD, TH, THead, TR, Table, TableWrapper } from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/utils";

const PAYMENT_LABELS = { pending: "Pending", paid: "Paid", failed: "Failed", refunded: "Refunded" };

export default function BuyerPaymentsPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch(`/api/payments/me?page=${page}&limit=10`);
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
        eyebrow="Buying"
        title="Payment history"
        description="Every Stripe checkout you've started, with its real status. Orders are only marked paid after Stripe confirms the payment with our server."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/user/orders">View orders</Link>
          </Button>
        }
      />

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
          icon={Receipt}
          title="No payments yet"
          description="When you start a Stripe checkout, a payment record appears here with its live status — pending, paid, failed or refunded."
          action={
            <Button asChild>
              <Link href="/listings">Browse listings</Link>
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
                  <TH>Amount</TH>
                  <TH>Method</TH>
                  <TH>Status</TH>
                  <TH>Stripe reference</TH>
                  <TH className="text-right">Actions</TH>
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
                    <TD className="whitespace-nowrap font-semibold">{formatPrice(payment.amount)}</TD>
                    <TD className="capitalize">{payment.method || "stripe"}</TD>
                    <TD>
                      <StatusBadge status={payment.status} label={PAYMENT_LABELS[payment.status] || payment.status} />
                    </TD>
                    <TD className="max-w-[13rem]">
                      <span className="block truncate font-mono text-xs text-muted-foreground" title={payment.paymentIntentId || payment.transactionId || ""}>
                        {payment.paymentIntentId || payment.transactionId || "—"}
                      </span>
                    </TD>
                    <TD className="text-right">
                      {payment.orderId ? (
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/dashboard/user/orders/${payment.orderId}`}>View order</Link>
                        </Button>
                      ) : null}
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
