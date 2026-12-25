"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, DollarSign, Receipt, RefreshCw, RotateCcw, Search } from "lucide-react";
import PageHeader from "@/components/page-header";
import Pagination from "@/components/pagination";
import StatCard from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { TBody, TD, TH, THead, TR, Table, TableWrapper } from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import { PAYMENT_TRANSACTION_STATUSES } from "@/lib/constants";
import { formatDateTime, formatPrice, PAYMENT_STATUS_LABELS, statusLabel } from "@/lib/utils";

function TransactionsSkeleton() {
  return (
    <div className="surface space-y-3 p-5">
      {Array.from({ length: 6 }).map((_, index) => (
        <Skeleton key={index} className="h-14 w-full" />
      ))}
    </div>
  );
}

function AdminTransactionsContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState(searchParams.get("status") || "all");
  const [searchInput, setSearchInput] = useState(searchParams.get("search") || "");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [page, setPage] = useState(1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPayments = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: "15" });
      if (status !== "all") params.set("status", status);
      if (search) params.set("search", search);
      const result = await apiFetch(`/api/admin/payments?${params.toString()}`);
      setData(result);
      setError("");
    } catch (requestError) {
      setError(requestError?.message || "Could not load transactions.");
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  function refreshPayments() {
    setLoading(true);
    fetchPayments();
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

  function clearFilters() {
    setLoading(true);
    setStatus("all");
    setSearch("");
    setSearchInput("");
    setPage(1);
  }

  const items = data?.items || [];
  const summary = data?.summary || {
    paidAmount: 0,
    refundedAmount: 0,
    pendingAmount: 0,
    netRevenue: 0,
    paidCount: 0,
    refundedCount: 0,
    pendingCount: 0,
  };
  const filtersActive = status !== "all" || Boolean(search);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Transactions"
        description="Track every Stripe Checkout payment, pending session and refund across the marketplace."
        actions={
          <Button variant="outline" onClick={refreshPayments} disabled={loading}>
            <RefreshCw className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Net revenue"
          value={formatPrice(summary.netRevenue)}
          hint="Paid minus refunded"
          icon={DollarSign}
          tone="success"
          loading={loading && !data}
        />
        <StatCard
          label="Paid"
          value={formatPrice(summary.paidAmount)}
          hint={`${summary.paidCount} transaction${summary.paidCount === 1 ? "" : "s"}`}
          icon={CheckCircle2}
          loading={loading && !data}
        />
        <StatCard
          label="Pending"
          value={formatPrice(summary.pendingAmount)}
          hint={`${summary.pendingCount} awaiting confirmation`}
          icon={Clock}
          tone="warning"
          loading={loading && !data}
        />
        <StatCard
          label="Refunded"
          value={formatPrice(summary.refundedAmount)}
          hint={`${summary.refundedCount} refund${summary.refundedCount === 1 ? "" : "s"}`}
          icon={RotateCcw}
          tone="danger"
          loading={loading && !data}
        />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={submitSearch} role="search" className="flex flex-1 items-center gap-2 lg:max-w-md">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search transaction ID, user or listing…"
              aria-label="Search transactions"
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="outline">Search</Button>
        </form>

        <Select value={status} onChange={(event) => handleStatusChange(event.target.value)} aria-label="Filter by payment status" className="w-44">
          <option value="all">All statuses</option>
          {PAYMENT_TRANSACTION_STATUSES.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </Select>
      </div>

      {error ? (
        <ErrorState title="Could not load transactions" message={error} onRetry={refreshPayments} />
      ) : loading ? (
        <TransactionsSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={filtersActive ? "No transactions match these filters" : "No transactions yet"}
          description={filtersActive ? "Try a different status or search query." : "Stripe payment records will appear here once buyers check out."}
          action={filtersActive ? <Button variant="outline" onClick={clearFilters}>Clear filters</Button> : null}
        />
      ) : (
        <>
          <TableWrapper>
            <Table>
              <THead>
                <TR>
                  <TH>Order / Item</TH>
                  <TH>Buyer</TH>
                  <TH>Seller</TH>
                  <TH>Amount</TH>
                  <TH>Status</TH>
                  <TH>Stripe reference</TH>
                  <TH>Date</TH>
                </TR>
              </THead>
              <TBody>
                {items.map((payment) => (
                  <TR key={payment.id}>
                    <TD className="max-w-[14rem]">
                      <p className="font-mono text-xs font-semibold text-foreground">{payment.order?.orderNumber || "—"}</p>
                      <p className="truncate text-xs text-muted-foreground">{payment.order?.listingTitle || "Listing"}</p>
                    </TD>
                    <TD className="max-w-[10rem]">
                      <p className="truncate text-sm">{payment.order?.buyer?.name || "—"}</p>
                      <p className="truncate text-xs text-muted-foreground">{payment.order?.buyer?.email || ""}</p>
                    </TD>
                    <TD className="max-w-[10rem]">
                      <p className="truncate text-sm">{payment.order?.seller?.name || "—"}</p>
                    </TD>
                    <TD className="whitespace-nowrap font-semibold">{formatPrice(payment.amount)}</TD>
                    <TD>
                      <StatusBadge status={payment.status} label={statusLabel(payment.status, PAYMENT_STATUS_LABELS)} />
                    </TD>
                    <TD className="max-w-[12rem]">
                      <span className="block truncate font-mono text-xs text-muted-foreground" title={payment.transactionId}>
                        {payment.transactionId || "—"}
                      </span>
                    </TD>
                    <TD className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDateTime(payment.createdAt)}
                    </TD>
                  </TR>
                ))}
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
    </div>
  );
}

export default function AdminTransactionsPage() {
  return (
    <Suspense fallback={<TransactionsSkeleton />}>
      <AdminTransactionsContent />
    </Suspense>
  );
}
