"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, RefreshCw, Search, Star, Store, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import Pagination from "@/components/pagination";
import ConfirmDialog from "@/components/confirm-dialog";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiFetch } from "@/lib/api";
import { conditionLabel, formatDate, formatDateTime, formatPrice, LISTING_STATUS_LABELS, onImageError, resolveImage, statusLabel } from "@/lib/utils";

const STATUS_TABS = [
  { value: "all", label: "All listings" },
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "sold", label: "Sold" },
];

const VALID_STATUSES = STATUS_TABS.map((tab) => tab.value);

function ListingsSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="surface flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
          <Skeleton className="aspect-[4/3] w-full rounded-[var(--radius)] sm:size-36 sm:aspect-auto" />
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-9 w-full rounded-full sm:w-36" />
        </div>
      ))}
    </div>
  );
}

function AdminListingsContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status");
  const initialSearch = searchParams.get("search") || "";
  const initialCategory = searchParams.get("category") || "all";

  const [status, setStatus] = useState(VALID_STATUSES.includes(initialStatus) ? initialStatus : "all");
  const [category, setCategory] = useState(initialCategory);
  const [categories, setCategories] = useState([]);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");
  const [rejecting, setRejecting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    apiFetch("/api/admin/categories")
      .then((result) => setCategories(result.categories || []))
      .catch(() => setCategories([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "8" });
      if (status !== "all") params.set("status", status);
      if (category !== "all") params.set("category", category);
      if (search) params.set("search", search);
      const result = await apiFetch(`/api/admin/listings?${params.toString()}`);
      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Could not load listings.");
    } finally {
      setLoading(false);
    }
  }, [page, status, category, search]);

  useEffect(() => {
    load();
  }, [load]);

  function changeStatus(next) {
    setStatus(next);
    setPage(1);
  }

  function changeCategory(next) {
    setCategory(next);
    setPage(1);
  }

  function submitSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function approveListing(listing) {
    setBusyId(listing.id);
    try {
      const result = await apiFetch(`/api/admin/listings/${listing.id}/moderate`, {
        method: "PATCH",
        body: { action: "approve", reason: "" },
      });
      toast.success(result.message || "Listing approved and published", { description: `“${listing.title}” is now live for buyers.` });
      await load();
    } catch (requestError) {
      toast.error(requestError?.message || "Could not approve this listing");
    } finally {
      setBusyId("");
    }
  }

  function openReject(listing) {
    setRejectTarget(listing);
    setRejectReason("");
    setRejectError("");
  }

  async function submitReject(event) {
    event.preventDefault();
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 3) {
      setRejectError("Add a short reason so the seller knows what to fix");
      return;
    }
    setRejecting(true);
    try {
      const result = await apiFetch(`/api/admin/listings/${rejectTarget.id}/moderate`, {
        method: "PATCH",
        body: { action: "reject", reason: rejectReason.trim() },
      });
      toast.success(result.message || "Listing rejected", { description: "The seller has been notified with your reason." });
      setRejectTarget(null);
      await load();
    } catch (requestError) {
      toast.error(requestError?.message || "Could not reject this listing");
      if (requestError?.status === 409) {
        setRejectTarget(null);
        await load();
      }
    } finally {
      setRejecting(false);
    }
  }

  async function toggleFeature(listing) {
    setBusyId(listing.id);
    try {
      const result = await apiFetch(`/api/admin/listings/${listing.id}/feature`, {
        method: "PATCH",
        body: { isFeatured: !listing.isFeatured },
      });
      toast.success(result.message || (listing.isFeatured ? "Removed from featured" : "Listing featured"));
      await load();
    } catch (requestError) {
      toast.error(requestError?.message || "Could not update featured status");
    } finally {
      setBusyId("");
    }
  }

  function openDelete(listing) {
    setDeleteTarget(listing);
    setDeleteReason("");
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await apiFetch(`/api/admin/listings/${deleteTarget.id}`, {
        method: "DELETE",
        body: { reason: deleteReason.trim() },
      });
      toast.success(result.message || "Listing removed from the marketplace");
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
  const filtersActive = status !== "all" || category !== "all" || Boolean(search);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Listings"
        description="Moderate every listing on Bechedaw. Approve listings that meet the rules, reject those that need changes with a clear reason, feature standout items, or remove listings that break policy."
        actions={
          <Button variant="outline" onClick={load} disabled={loading}>
            <RefreshCw className={loading ? "animate-spin" : ""} aria-hidden="true" /> Refresh
          </Button>
        }
      />

      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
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
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <form onSubmit={submitSearch} role="search" className="flex flex-1 items-center gap-2 xl:w-80 xl:flex-none">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search title, location or seller…"
                aria-label="Search listings"
                className="pl-10"
              />
            </div>
            <Button type="submit" variant="outline">
              Search
            </Button>
          </form>
          <Select value={category} onChange={(event) => changeCategory(event.target.value)} aria-label="Filter by category" className="sm:w-44">
            <option value="all">All categories</option>
            {categories.map((item) => (
              <option key={item.id || item._id} value={item.id || item._id}>
                {item.name}
                {item.isActive ? "" : " (inactive)"}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {error ? (
        <ErrorState title="Could not load listings" message={error} onRetry={load} />
      ) : loading ? (
        <ListingsSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Store}
          title={
            status === "pending" && !search && category === "all"
              ? "No listings are waiting for review"
              : filtersActive
                ? "No listings match these filters"
                : "No listings yet"
          }
          description={
            status === "pending" && !search && category === "all"
              ? "You're all caught up. When sellers submit new or edited listings, they'll appear here for moderation."
              : filtersActive
                ? "Try a different status tab, category or search term."
                : "Once approved sellers create listings, they will show up here for review."
          }
          action={
            filtersActive ? (
              <Button
                variant="outline"
                onClick={() => {
                  changeStatus("all");
                  changeCategory("all");
                  setSearch("");
                  setSearchInput("");
                }}
              >
                Clear filters
              </Button>
            ) : null
          }
        />
      ) : (
        <ul className="space-y-4">
          {items.map((listing) => {
            const isBusy = busyId === listing.id;
            const canModerate = listing.status === "pending" || listing.status === "rejected";
            const canFeature = listing.status === "approved" && listing.isActive;
            const isLive = listing.status === "approved" && listing.isActive;
            return (
              <li key={listing.id} className="surface overflow-hidden">
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:gap-5 sm:p-5">
                  <Link
                    href={isLive ? `/listings/${listing.id}` : `/dashboard/seller/listings/${listing.id}/edit`}
                    target={isLive ? "_blank" : undefined}
                    rel={isLive ? "noreferrer" : undefined}
                    className="block shrink-0 overflow-hidden rounded-[var(--radius)] border border-border bg-muted sm:size-36"
                  >
                    <img
                      src={resolveImage(listing.images?.[0])}
                      alt=""
                      onError={onImageError()}
                      className="aspect-[4/3] w-full object-cover sm:size-full sm:aspect-auto"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={listing.status} label={statusLabel(listing.status, LISTING_STATUS_LABELS)} />
                      {listing.isFeatured && listing.status === "approved" ? (
                        <Badge variant="accent">
                          <Star aria-hidden="true" /> Featured
                        </Badge>
                      ) : null}
                      {listing.status === "approved" && !listing.isActive ? <Badge variant="outline">Paused by seller</Badge> : null}
                      <Badge variant="secondary">{conditionLabel(listing.condition)}</Badge>
                    </div>

                    <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-foreground sm:text-xl">
                      {isLive ? (
                        <Link href={`/listings/${listing.id}`} target="_blank" rel="noreferrer" className="hover:text-primary">
                          {listing.title}
                        </Link>
                      ) : (
                        listing.title
                      )}
                    </h3>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {[listing.category?.name || "Uncategorized", listing.location].filter(Boolean).join(" · ")} · Submitted {formatDate(listing.createdAt)}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <span className="font-display text-xl font-semibold text-foreground">{formatPrice(listing.price)}</span>
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Eye className="size-3.5" aria-hidden="true" /> {listing.views || 0} views
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Seller: <span className="font-medium text-foreground">{listing.seller?.name || "Unknown"}</span>
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground text-pretty">{listing.description}</p>

                    {listing.status === "rejected" && listing.rejectionReason ? (
                      <p className="mt-3 rounded-[calc(var(--radius)-4px)] border border-destructive/25 bg-destructive/[0.06] px-3 py-2 text-xs leading-relaxed text-destructive text-pretty">
                        <span className="font-semibold">Rejection reason given to seller:</span> {listing.rejectionReason}
                      </p>
                    ) : null}
                    {listing.status === "sold" ? (
                      <p className="mt-3 text-xs text-muted-foreground">
                        Sold and closed. This listing can no longer be edited, featured or moderated.
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-col gap-2 sm:w-44">
                    {canModerate ? (
                      <>
                        <Button onClick={() => approveListing(listing)} disabled={isBusy} size="sm">
                          <CheckCircle2 aria-hidden="true" /> {isBusy ? "Working…" : listing.status === "rejected" ? "Approve anyway" : "Approve & publish"}
                        </Button>
                        <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => openReject(listing)} disabled={isBusy}>
                          <XCircle aria-hidden="true" /> {listing.status === "rejected" ? "Update rejection" : "Reject"}
                        </Button>
                      </>
                    ) : null}
                    {canFeature ? (
                      <Button variant="outline" size="sm" onClick={() => toggleFeature(listing)} disabled={isBusy}>
                        <Star className={listing.isFeatured ? "fill-current" : ""} aria-hidden="true" />
                        {isBusy ? "Working…" : listing.isFeatured ? "Remove featured" : "Feature on homepage"}
                      </Button>
                    ) : null}
                    {isLive ? (
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/listings/${listing.id}`} target="_blank" rel="noreferrer">
                          <Eye aria-hidden="true" /> View public page
                        </Link>
                      </Button>
                    ) : null}
                    {listing.sellerId ? (
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/dashboard/admin/sellers?tab=sellers&search=${encodeURIComponent(listing.seller?.name || "")}`}>View seller</Link>
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => openDelete(listing)}
                      disabled={isBusy}
                    >
                      <Trash2 aria-hidden="true" /> Delete listing
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !error && data?.pagination ? <Pagination pagination={data.pagination} onPageChange={setPage} /> : null}

      {/* ------------------------------- Reject dialog ------------------------------ */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open && !rejecting) setRejectTarget(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Reject “{rejectTarget?.title}”?</DialogTitle>
            <DialogDescription>
              The listing is hidden from buyers immediately and the seller is notified. Your reason is shown to the seller so they know what to fix
              before resubmitting.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitReject} noValidate className="space-y-4">
            <Field
              label="Reason for rejection"
              htmlFor="reject-reason"
              error={rejectError}
              hint={`${rejectReason.trim().length}/400 characters · at least 3`}
              required
            >
              <Textarea
                id="reject-reason"
                value={rejectReason}
                onChange={(event) => {
                  setRejectReason(event.target.value);
                  if (rejectError) setRejectError("");
                }}
                rows={3}
                maxLength={400}
                placeholder="e.g. Photos are too blurry to verify the item's condition. Please upload clear photos."
                aria-invalid={Boolean(rejectError)}
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRejectTarget(null)} disabled={rejecting}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={rejecting}>
                {rejecting ? "Rejecting…" : "Reject listing"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ------------------------------- Delete dialog ------------------------------ */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title="Permanently delete this listing?"
        description={
          deleteTarget
            ? `“${deleteTarget.title}” will be removed from the marketplace and from buyers' wishlists, and the seller is notified. Unpaid checkouts for it are cancelled. Listings with paid orders awaiting fulfilment cannot be deleted. Completed order history keeps its snapshot. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete listing"
        onConfirm={confirmDelete}
        loading={deleting}
      >
        <div className="space-y-2">
          <label htmlFor="delete-listing-reason" className="text-sm font-medium leading-none">
            Reason (optional)
          </label>
          <Textarea
            id="delete-listing-reason"
            value={deleteReason}
            onChange={(event) => setDeleteReason(event.target.value)}
            rows={2}
            maxLength={300}
            placeholder="e.g. Prohibited item. Shared with the seller in their notification."
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}

export default function AdminListingsPage() {
  return (
    <Suspense fallback={<ListingsSkeleton />}>
      <AdminListingsContent />
    </Suspense>
  );
}
