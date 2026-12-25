"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageSquareText, RefreshCw, Search, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import Pagination from "@/components/pagination";
import ConfirmDialog from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { TBody, TD, TH, THead, TR, Table, TableWrapper } from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import { cn, formatDate } from "@/lib/utils";

function StarRow({ rating }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={cn("size-3.5", value <= rating ? "fill-[#c9a24b] text-[#c9a24b]" : "text-muted-foreground/35")}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export default function AdminReviewsPage() {
  const [rating, setRating] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchReviews = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: "15" });
      if (rating !== "all") params.set("rating", rating);
      if (search) params.set("search", search);
      const result = await apiFetch(`/api/admin/reviews?${params.toString()}`);
      setData(result);
      setError("");
    } catch (requestError) {
      setError(requestError?.message || "Could not load reviews.");
    } finally {
      setLoading(false);
    }
  }, [page, rating, search]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  function refreshReviews() {
    setLoading(true);
    fetchReviews();
  }

  function submitSearch(event) {
    event.preventDefault();
    setLoading(true);
    setPage(1);
    setSearch(searchInput.trim());
  }

  function handleRatingChange(next) {
    setLoading(true);
    setRating(next);
    setPage(1);
  }

  function clearFilters() {
    setLoading(true);
    setRating("all");
    setSearch("");
    setSearchInput("");
    setPage(1);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/admin/reviews/${deleteTarget.id}`, { method: "DELETE" });
      toast.success("Review removed");
      setDeleteTarget(null);
      await fetchReviews();
    } catch (deleteError) {
      toast.error(deleteError?.message || "Could not remove review");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const items = data?.items || [];
  const filtersActive = rating !== "all" || Boolean(search);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Reviews"
        description="Moderate buyer reviews submitted after delivered orders and remove spam or abusive feedback."
        actions={
          <Button variant="outline" onClick={refreshReviews} disabled={loading}>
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
              placeholder="Search comment, listing, buyer or seller…"
              aria-label="Search reviews"
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="outline">Search</Button>
        </form>

        <Select value={rating} onChange={(event) => handleRatingChange(event.target.value)} aria-label="Filter by rating" className="w-40">
          <option value="all">All ratings</option>
          <option value="5">5 stars</option>
          <option value="4">4 stars</option>
          <option value="3">3 stars</option>
          <option value="2">2 stars</option>
          <option value="1">1 star</option>
        </Select>
      </div>

      {error ? (
        <ErrorState title="Could not load reviews" message={error} onRetry={refreshReviews} />
      ) : loading ? (
        <div className="surface space-y-3 p-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title={filtersActive ? "No reviews match these filters" : "No reviews yet"}
          description={filtersActive ? "Try a different rating or search query." : "Buyer reviews will appear here after orders are delivered."}
          action={filtersActive ? <Button variant="outline" onClick={clearFilters}>Clear filters</Button> : null}
        />
      ) : (
        <>
          <TableWrapper>
            <Table>
              <THead>
                <TR>
                  <TH>Listing</TH>
                  <TH>Rating</TH>
                  <TH>Comment</TH>
                  <TH>Buyer</TH>
                  <TH>Seller</TH>
                  <TH>Date</TH>
                  <TH className="text-right">Action</TH>
                </TR>
              </THead>
              <TBody>
                {items.map((review) => (
                  <TR key={review.id}>
                    <TD className="max-w-[12rem]">
                      <p className="truncate font-medium text-foreground">{review.listingTitle}</p>
                    </TD>
                    <TD className="whitespace-nowrap">
                      <StarRow rating={review.rating} />
                    </TD>
                    <TD className="max-w-md">
                      <p className="line-clamp-2 text-sm text-foreground/85">{review.comment}</p>
                    </TD>
                    <TD className="max-w-[9rem]">
                      <p className="truncate text-sm">{review.reviewer?.name || "Buyer"}</p>
                    </TD>
                    <TD className="max-w-[9rem]">
                      <p className="truncate text-sm">{review.seller?.name || "Seller"}</p>
                    </TD>
                    <TD className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(review.createdAt)}</TD>
                    <TD className="text-right">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setDeleteTarget(review)}
                        aria-label={`Delete review for ${review.listingTitle}`}
                        title="Delete review"
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title="Remove this review?"
        description={
          deleteTarget
            ? `This deletes the ${deleteTarget.rating}-star review for “${deleteTarget.listingTitle}” and notifies the seller.`
            : ""
        }
        confirmLabel="Remove review"
        onConfirm={confirmDelete}
        loading={deleting}
      />
    </div>
  );
}
