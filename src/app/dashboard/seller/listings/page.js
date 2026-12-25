"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, ListPlus, Pencil, Plus, Search, Store, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import Pagination from "@/components/pagination";
import ConfirmDialog from "@/components/confirm-dialog";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TBody, TD, TH, THead, TR, Table, TableWrapper } from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import { formatDate, formatPrice, LISTING_STATUS_LABELS, onImageError, resolveImage, statusLabel } from "@/lib/utils";

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "sold", label: "Sold" },
];

const VALID_STATUSES = STATUS_TABS.map((tab) => tab.value);

function ListingsSkeleton() {
  return (
    <div className="surface space-y-3 p-5">
      {Array.from({ length: 5 }).map((_, index) => (
        <Skeleton key={index} className="h-16 w-full" />
      ))}
    </div>
  );
}

function SellerListingsContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status");
  const [status, setStatus] = useState(VALID_STATUSES.includes(initialStatus) ? initialStatus : "all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "8" });
      if (status !== "all") params.set("status", status);
      if (search) params.set("search", search);
      const result = await apiFetch(`/api/seller/listings?${params.toString()}`);
      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Could not load your listings.");
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    load();
  }, [load]);

  function changeStatus(next) {
    setStatus(next);
    setPage(1);
  }

  function submitSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function toggleAvailability(listing, nextValue) {
    setBusyId(listing.id);
    try {
      const result = await apiFetch(`/api/seller/listings/${listing.id}/availability`, {
        method: "PATCH",
        body: { isActive: nextValue },
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((item) => (item.id === listing.id ? result.listing : item)),
            }
          : prev
      );
      toast.success(result.message || (nextValue ? "Listing is live" : "Listing paused"));
    } catch (requestError) {
      toast.error(requestError?.message || "Could not update availability");
      await load();
    } finally {
      setBusyId("");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await apiFetch(`/api/seller/listings/${deleteTarget.id}`, { method: "DELETE" });
      toast.success(result.message || "Listing deleted");
      setDeleteTarget(null);
      if (data?.items?.length === 1 && page > 1) setPage((value) => value - 1);
      else await load();
    } catch (requestError) {
      toast.error(requestError?.message || "Could not delete this listing");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const items = data?.items || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Selling"
        title="My listings"
        description="Every listing you've created. New and edited listings are reviewed by an admin before they go live."
        actions={
          <Button asChild>
            <Link href="/dashboard/seller/listings/create">
              <Plus aria-hidden="true" /> Create listing
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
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
        <form onSubmit={submitSearch} role="search" className="flex w-full items-center gap-2 lg:w-80">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search your listings…"
              aria-label="Search your listings"
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
      </div>

      {error ? (
        <ErrorState title="Could not load your listings" message={error} onRetry={load} />
      ) : loading ? (
        <ListingsSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Store}
          title={status === "all" && !search ? "You haven't created any listings yet" : "No listings match these filters"}
          description={
            status === "all" && !search
              ? "Create your first listing with clear photos, an honest description and a fair price. An admin reviews it before it appears publicly."
              : "Try a different status tab or clear your search to see more of your listings."
          }
          action={
            status === "all" && !search ? (
              <Button asChild>
                <Link href="/dashboard/seller/listings/create">
                  <ListPlus aria-hidden="true" /> Create your first listing
                </Link>
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setStatus("all");
                  setSearch("");
                  setSearchInput("");
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <TableWrapper>
          <Table>
            <THead>
              <TR>
                <TH>Listing</TH>
                <TH>Price</TH>
                <TH>Status</TH>
                <TH>Live to buyers</TH>
                <TH>Views</TH>
                <TH>Updated</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {items.map((listing) => {
                const canToggle = listing.status === "approved";
                const paused = listing.status === "approved" && !listing.isActive;
                const isBusy = busyId === listing.id;
                return (
                  <TR key={listing.id}>
                    <TD className="min-w-[16rem] max-w-[22rem]">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveImage(listing.images?.[0])}
                          alt=""
                          onError={onImageError()}
                          className="size-14 shrink-0 rounded-[calc(var(--radius)-5px)] border border-border object-cover"
                        />
                        <div className="min-w-0">
                          <Link
                            href={`/dashboard/seller/listings/${listing.id}/edit`}
                            className="block truncate font-semibold text-foreground hover:text-primary"
                            title={listing.title}
                          >
                            {listing.title}
                          </Link>
                          <p className="truncate text-xs text-muted-foreground">
                            {[listing.category?.name, listing.location].filter(Boolean).join(" · ")}
                          </p>
                          {listing.isFeatured && listing.status === "approved" ? (
                            <Badge variant="accent" className="mt-1">
                              Featured
                            </Badge>
                          ) : null}
                          {listing.status === "rejected" && listing.rejectionReason ? (
                            <p className="mt-1.5 rounded-[calc(var(--radius)-6px)] bg-destructive/[0.07] px-2.5 py-1.5 text-xs leading-snug text-destructive text-pretty">
                              <span className="font-semibold">Reason:</span> {listing.rejectionReason}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </TD>
                    <TD className="whitespace-nowrap font-semibold">{formatPrice(listing.price)}</TD>
                    <TD>
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={listing.status} label={statusLabel(listing.status, LISTING_STATUS_LABELS)} />
                        {paused ? <Badge variant="outline">Paused</Badge> : null}
                      </div>
                    </TD>
                    <TD>
                      {canToggle ? (
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={listing.isActive}
                            onCheckedChange={(checked) => toggleAvailability(listing, checked)}
                            disabled={isBusy}
                            aria-label={listing.isActive ? `Pause ${listing.title}` : `Resume ${listing.title}`}
                          />
                          <span className="whitespace-nowrap text-xs text-muted-foreground">
                            {isBusy ? "Saving…" : listing.isActive ? "Live" : "Paused"}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {listing.status === "sold"
                            ? "Sold — closed"
                            : listing.status === "pending"
                              ? "After approval"
                              : "Not visible"}
                        </span>
                      )}
                    </TD>
                    <TD className="whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-sm">
                        <Eye className="size-3.5 text-muted-foreground" aria-hidden="true" />
                        {(listing.views || 0).toLocaleString("en-US")}
                      </span>
                    </TD>
                    <TD className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(listing.updatedAt)}</TD>
                    <TD>
                      <div className="flex items-center justify-end gap-1">
                        {listing.status === "approved" && listing.isActive ? (
                          <Button asChild variant="ghost" size="icon-sm" aria-label={`View ${listing.title} publicly`} title="View public page">
                            <Link href={`/listings/${listing.id}`} target="_blank" rel="noreferrer">
                              <Eye aria-hidden="true" />
                            </Link>
                          </Button>
                        ) : null}
                        <Button asChild variant="ghost" size="icon-sm" aria-label={`Edit ${listing.title}`} title="Edit listing">
                          <Link href={`/dashboard/seller/listings/${listing.id}/edit`}>
                            <Pencil aria-hidden="true" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setDeleteTarget(listing)}
                          aria-label={`Delete ${listing.title}`}
                          title="Delete listing"
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </TableWrapper>
      )}

      {!loading && !error && data?.pagination ? <Pagination pagination={data.pagination} onPageChange={setPage} /> : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete this listing?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" will be removed from Bechedaw and from buyers' wishlists. Completed order history is kept. Unpaid checkouts for it will be cancelled. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete listing"
        onConfirm={confirmDelete}
        loading={deleting}
      />
    </div>
  );
}

export default function SellerListingsPage() {
  return (
    <Suspense fallback={<ListingsSkeleton />}>
      <SellerListingsContent />
    </Suspense>
  );
}
