"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Eye,
  FileText,
  Search,
  Store,
  UserRound,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import Pagination from "@/components/pagination";
import UserAvatar from "@/components/user-avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TBody, TD, TH, THead, TR, Table, TableWrapper } from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import {
  formatDate,
  formatDateTime,
  formatPrice,
  onImageError,
  resolveImage,
  LISTING_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  statusLabel,
} from "@/lib/utils";

const APPLICATION_TABS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

const SELLER_STATUS_OPTIONS = [
  { value: "all", label: "All sellers" },
  { value: "approved", label: "Approved" },
  { value: "pending", label: "Pending" },
  { value: "rejected", label: "Rejected" },
];

const STATUS_BADGE = { pending: "warning", approved: "success", rejected: "danger" };

function statusBadgeVariant(status) {
  return STATUS_BADGE[status] || "secondary";
}

function isImageUrl(url = "") {
  return /\.(jpe?g|png|webp|gif)(\?.*)?$/i.test(url);
}

/* ----------------------------- Applications panel ---------------------------- */

function ApplicationsPanel({ initialStatus }) {
  const [status, setStatus] = useState(APPLICATION_TABS.some((tab) => tab.value === initialStatus) ? initialStatus : "pending");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewTarget, setReviewTarget] = useState(null); // { application, action }
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "8" });
      if (status !== "all") params.set("status", status);
      const result = await apiFetch(`/api/admin/seller-applications?${params.toString()}`);
      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Could not load seller applications.");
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

  function openReview(application, action) {
    setReviewTarget({ application, action });
    setNote("");
    setNoteError("");
  }

  async function submitReview(event) {
    event.preventDefault();
    if (!reviewTarget) return;
    const { application, action } = reviewTarget;
    if (action === "reject" && note.trim().length < 3) {
      setNoteError("Add a short reason so the applicant knows what to fix");
      return;
    }
    if (note.trim().length > 500) {
      setNoteError("Note must be 500 characters or fewer");
      return;
    }
    setSubmitting(true);
    try {
      const result = await apiFetch(`/api/admin/seller-applications/${application.id}`, {
        method: "PATCH",
        body: { action, note: note.trim() },
      });
      toast.success(result.message || (action === "approve" ? "Application approved" : "Application rejected"));
      setReviewTarget(null);
      await load();
    } catch (requestError) {
      toast.error(requestError?.message || "Could not review this application");
      if (requestError?.status === 409) {
        setReviewTarget(null);
        await load();
      }
    } finally {
      setSubmitting(false);
    }
  }

  const items = data?.items || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={status} onValueChange={changeStatus}>
          <TabsList>
            {APPLICATION_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {data?.pagination ? `${data.pagination.total} application${data.pagination.total === 1 ? "" : "s"}` : ""}
        </p>
      </div>

      {error ? (
        <ErrorState title="Could not load seller applications" message={error} onRetry={load} />
      ) : loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="surface space-y-3 p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="size-11 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-64 max-w-full" />
                </div>
              </div>
              <Skeleton className="h-20 w-full" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={status === "pending" ? "No applications waiting for review" : status === "all" ? "No seller applications yet" : `No ${status} applications`}
          description={
            status === "pending"
              ? "You're all caught up. New seller applications from buyer upgrades and seller signups will land here for review."
              : "Try another status tab to see earlier applications."
          }
          action={
            status !== "pending" ? (
              <Button variant="outline" onClick={() => changeStatus("pending")}>
                View pending queue
              </Button>
            ) : null
          }
        />
      ) : (
        <ul className="space-y-4">
          {items.map((application) => {
            const applicant = application.user || {};
            const pending = application.status === "pending";
            return (
              <li key={application.id} className="surface overflow-hidden">
                <div className="flex flex-col gap-4 p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <UserAvatar user={{ name: applicant.name || application.businessName, profileImage: applicant.profileImage }} className="size-11" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg font-semibold leading-tight text-foreground">{application.businessName}</h3>
                          <Badge variant={statusBadgeVariant(application.status)} className="capitalize">
                            {application.status}
                          </Badge>
                          <Badge variant={application.origin === "upgrade" ? "secondary" : "accent"}>
                            {application.origin === "upgrade" ? "Buyer upgrade" : "Seller signup"}
                          </Badge>
                        </div>
                        <p className="mt-0.5 truncate text-sm text-muted-foreground">
                          {applicant.name || "Applicant"}
                          {applicant.email ? ` · ${applicant.email}` : ""}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Applied {formatDateTime(application.createdAt)}
                          {applicant.role ? (
                            <>
                              {" "}
                              · Account: <span className="capitalize">{applicant.role}</span>
                              {applicant.sellerStatus ? ` (${applicant.sellerStatus})` : ""}
                            </>
                          ) : null}
                        </p>
                      </div>
                    </div>
                    {pending ? (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button size="sm" onClick={() => openReview(application, "approve")}>
                          <CheckCircle2 aria-hidden="true" /> Approve
                        </Button>
                        <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => openReview(application, "reject")}>
                          <XCircle aria-hidden="true" /> Reject
                        </Button>
                      </div>
                    ) : null}
                  </div>

                  <div className="grid gap-4 rounded-[var(--radius)] border border-border bg-background/50 p-4 md:grid-cols-[1fr_15rem]">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">What they plan to sell</p>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground/85 text-pretty">{application.businessDescription}</p>
                      {application.reviewNote || application.reviewedAt ? (
                        <div className="mt-3 rounded-[calc(var(--radius)-4px)] bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
                          {application.reviewedAt ? (
                            <p>
                              <span className="font-semibold text-foreground">Reviewed</span> {formatDateTime(application.reviewedAt)}
                            </p>
                          ) : null}
                          {application.reviewNote ? (
                            <p className="mt-0.5">
                              <span className="font-semibold text-foreground">Note:</span> {application.reviewNote}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Verification document</p>
                      {application.nidOrDocument ? (
                        <a
                          href={application.nidOrDocument}
                          target="_blank"
                          rel="noreferrer"
                          className="group mt-2 block overflow-hidden rounded-[calc(var(--radius)-4px)] border border-border bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {isImageUrl(application.nidOrDocument) ? (
                            <img src={resolveImage(application.nidOrDocument)} alt="Verification document" onError={onImageError()} className="h-32 w-full object-cover transition-transform group-hover:scale-[1.02]" />
                          ) : (
                            <span className="flex h-32 flex-col items-center justify-center gap-1.5 text-primary">
                              <FileText className="size-8" aria-hidden="true" />
                              <span className="text-xs font-semibold">PDF document</span>
                            </span>
                          )}
                          <span className="flex items-center justify-between gap-2 border-t border-border px-3 py-2 text-xs font-semibold text-primary">
                            Open document <ExternalLink className="size-3.5" aria-hidden="true" />
                          </span>
                        </a>
                      ) : (
                        <p className="mt-2 rounded-[calc(var(--radius)-4px)] border border-dashed border-border p-3 text-xs text-muted-foreground">
                          No document was uploaded at signup.
                        </p>
                      )}
                      {applicant.email ? (
                        <Button asChild variant="ghost" size="sm" className="mt-2 w-full">
                          <Link href={`/dashboard/admin/users?search=${encodeURIComponent(applicant.email)}`}>
                            <UserRound aria-hidden="true" /> View applicant account
                          </Link>
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !error && data?.pagination ? <Pagination pagination={data.pagination} onPageChange={setPage} /> : null}

      <Dialog
        open={Boolean(reviewTarget)}
        onOpenChange={(open) => {
          if (!open && !submitting) setReviewTarget(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {reviewTarget?.action === "approve"
                ? `Approve “${reviewTarget?.application.businessName}”?`
                : `Reject “${reviewTarget?.application.businessName}”?`}
            </DialogTitle>
            <DialogDescription>
              {reviewTarget?.action === "approve"
                ? "The applicant becomes an approved seller right away and can create listings from their seller dashboard. A listing they create still needs separate admin approval before going live."
                : reviewTarget?.application.origin === "upgrade"
                  ? "The applicant stays a buyer and can update their details and apply again later."
                  : "The applicant keeps their account but cannot access seller tools. They can submit a new application with an updated document."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitReview} noValidate className="space-y-4">
            <Field
              label={reviewTarget?.action === "approve" ? "Note to applicant (optional)" : "Reason for rejection"}
              htmlFor="review-note"
              error={noteError}
              hint={`${note.trim().length}/500 characters${reviewTarget?.action === "reject" ? " · required, at least 3" : ""}`}
              required={reviewTarget?.action === "reject"}
            >
              <Textarea
                id="review-note"
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  if (noteError) setNoteError("");
                }}
                rows={3}
                maxLength={500}
                placeholder={
                  reviewTarget?.action === "approve"
                    ? "e.g. Details verified. Welcome aboard!"
                    : "e.g. The uploaded document is unreadable. Please upload a clear photo of your ID."
                }
                aria-invalid={Boolean(noteError)}
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReviewTarget(null)} disabled={submitting}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={reviewTarget?.action === "reject" ? "destructive" : "default"}
                disabled={submitting}
              >
                {submitting
                  ? "Saving…"
                  : reviewTarget?.action === "approve"
                    ? "Approve application"
                    : "Reject application"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------- Sellers panel ------------------------------- */

function SellersPanel({ initialSearch }) {
  const [status, setStatus] = useState("all");
  const [searchInput, setSearchInput] = useState(initialSearch || "");
  const [search, setSearch] = useState(initialSearch || "");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [detailTarget, setDetailTarget] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (status !== "all") params.set("status", status);
      if (search) params.set("search", search);
      const result = await apiFetch(`/api/admin/sellers?${params.toString()}`);
      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Could not load sellers.");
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

  async function openDetail(seller) {
    setDetailTarget(seller);
    setDetail(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const result = await apiFetch(`/api/admin/sellers/${seller.id}`);
      setDetail(result);
    } catch (requestError) {
      setDetailError(requestError?.message || "Could not load this seller.");
    } finally {
      setDetailLoading(false);
    }
  }

  function closeDetail(open) {
    if (!open) {
      setDetailTarget(null);
      setDetail(null);
      setDetailError("");
    }
  }

  const sellers = data?.items || [];
  const filtersActive = status !== "all" || Boolean(search);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={submitSearch} role="search" className="flex flex-1 items-center gap-2 lg:max-w-md">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search sellers by name, business or email…"
              aria-label="Search sellers"
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
        <Select value={status} onChange={(event) => changeStatus(event.target.value)} aria-label="Filter sellers by status" className="w-full sm:w-44">
          {SELLER_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>

      {error ? (
        <ErrorState title="Could not load sellers" message={error} onRetry={load} />
      ) : loading ? (
        <div className="surface space-y-3 p-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      ) : sellers.length === 0 ? (
        <EmptyState
          icon={Store}
          title={filtersActive ? "No sellers match these filters" : "No sellers yet"}
          description={
            filtersActive
              ? "Try a different status or search term."
              : "Approved sellers and pending seller signups will appear here once applications are reviewed."
          }
          action={
            filtersActive ? (
              <Button
                variant="outline"
                onClick={() => {
                  changeStatus("all");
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
        <>
          <TableWrapper>
            <Table>
              <THead>
                <TR>
                  <TH>Seller</TH>
                  <TH>Status</TH>
                  <TH>Listings</TH>
                  <TH>Paid sales</TH>
                  <TH>Revenue</TH>
                  <TH>Joined</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {sellers.map((seller) => (
                  <TR key={seller.id}>
                    <TD className="min-w-[15rem]">
                      <div className="flex items-center gap-3">
                        <UserAvatar user={seller} className="size-9" />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openDetail(seller)}
                            className="block max-w-[15rem] cursor-pointer truncate text-left font-semibold text-foreground hover:text-primary"
                          >
                            {seller.businessName || seller.name}
                          </button>
                          <span className="block max-w-[15rem] truncate text-xs text-muted-foreground">
                            {seller.name} · {seller.email}
                          </span>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <Badge variant={statusBadgeVariant(seller.sellerStatus)} className="capitalize">
                        {seller.sellerStatus || "—"}
                      </Badge>
                    </TD>
                    <TD className="whitespace-nowrap">
                      <span className="font-semibold">{seller.activeListingCount}</span>
                      <span className="text-muted-foreground"> live / {seller.listingCount} total</span>
                    </TD>
                    <TD className="whitespace-nowrap">{seller.salesCount}</TD>
                    <TD className="whitespace-nowrap font-semibold">{formatPrice(seller.revenue)}</TD>
                    <TD className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(seller.createdAt)}</TD>
                    <TD>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" onClick={() => openDetail(seller)} aria-label={`View ${seller.businessName || seller.name}`} title="View seller">
                          <Eye aria-hidden="true" />
                        </Button>
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/dashboard/admin/listings?search=${encodeURIComponent(seller.email)}`}>Listings</Link>
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </TableWrapper>
          {data?.pagination ? <Pagination pagination={data.pagination} onPageChange={setPage} /> : null}
        </>
      )}

      <Dialog open={Boolean(detailTarget)} onOpenChange={closeDetail}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{detailTarget?.businessName || detailTarget?.name}</DialogTitle>
            <DialogDescription>
              {detailTarget?.name} · {detailTarget?.email}
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : detailError ? (
            <ErrorState title="Could not load seller" message={detailError} onRetry={() => detailTarget && openDetail(detailTarget)} />
          ) : detail ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={statusBadgeVariant(detail.seller.sellerStatus)} className="capitalize">
                  {detail.seller.sellerStatus || "Seller"}
                </Badge>
                {detail.seller.isBanned ? <Badge variant="danger">Banned</Badge> : null}
                <span className="text-xs text-muted-foreground">Joined {formatDateTime(detail.seller.createdAt)}</span>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-[var(--radius)] border border-border bg-background/50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Revenue</p>
                  <p className="mt-1 font-display text-2xl font-semibold">{formatPrice(detail.stats.revenue)}</p>
                  <p className="text-xs text-muted-foreground">{detail.stats.sales} paid sales</p>
                </div>
                <div className="rounded-[var(--radius)] border border-border bg-background/50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Listings</p>
                  <p className="mt-1 font-display text-2xl font-semibold">{detail.listings.length}</p>
                  <p className="text-xs text-muted-foreground">{detail.listings.filter((l) => l.status === "approved" && l.isActive).length} live</p>
                </div>
                <div className="rounded-[var(--radius)] border border-border bg-background/50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Phone</p>
                  <p className="mt-1.5 text-sm font-medium">{detail.seller.phone || "—"}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{detail.seller.address || "No address on file"}</p>
                </div>
              </div>

              {detail.seller.businessDescription ? (
                <div className="rounded-[var(--radius)] border border-border bg-background/50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Business description</p>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground/85 text-pretty">{detail.seller.businessDescription}</p>
                </div>
              ) : null}

              <div>
                <h3 className="mb-2 text-sm font-semibold">Listings ({detail.listings.length})</h3>
                {detail.listings.length ? (
                  <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-[var(--radius)] border border-border">
                    {detail.listings.map((listing) => (
                      <li key={listing.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                        <img src={resolveImage(listing.images?.[0])} alt="" onError={onImageError()} className="size-10 shrink-0 rounded-[calc(var(--radius)-6px)] border border-border object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">{listing.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatPrice(listing.price)} · {listing.category?.name || "Uncategorized"} · {listing.views || 0} views
                          </p>
                        </div>
                        <StatusBadge status={listing.status} label={statusLabel(listing.status, LISTING_STATUS_LABELS)} />
                        {listing.status === "approved" && !listing.isActive ? <Badge variant="outline">Paused</Badge> : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-[var(--radius)] border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                    This seller has not created any listings yet.
                  </p>
                )}
              </div>

              {detail.recentSales?.length ? (
                <div>
                  <h3 className="mb-2 text-sm font-semibold">Recent orders</h3>
                  <ul className="divide-y divide-border rounded-[var(--radius)] border border-border">
                    {detail.recentSales.slice(0, 5).map((order) => (
                      <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{order.listing?.title || "Listing"}</p>
                          <p className="text-xs text-muted-foreground">
                            {order.orderNumber} · {formatDate(order.createdAt)} · {order.buyer?.name || "Buyer"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{formatPrice(order.amount)}</span>
                          <StatusBadge status={order.status} label={statusLabel(order.status, ORDER_STATUS_LABELS)} />
                          <StatusBadge status={order.paymentStatus} label={statusLabel(order.paymentStatus, PAYMENT_STATUS_LABELS)} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <DialogFooter>
                <Button asChild variant="outline">
                  <Link href={`/dashboard/admin/users?search=${encodeURIComponent(detail.seller.email)}`}>
                    <UserRound aria-hidden="true" /> Open user account
                  </Link>
                </Button>
                <Button asChild>
                  <Link href={`/dashboard/admin/listings?search=${encodeURIComponent(detail.seller.email)}`}>Moderate listings</Link>
                </Button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ---------------------------------- Page ----------------------------------- */

function AdminSellersContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab");
  const initialSearch = searchParams.get("search") || "";
  const [tab, setTab] = useState(initialTab === "sellers" ? "sellers" : "applications");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Sellers & applications"
        description="Review seller applications, approve or reject them with a note, and keep an eye on every seller's listings and sales."
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="applications">
            <ClipboardCheck aria-hidden="true" /> Applications
          </TabsTrigger>
          <TabsTrigger value="sellers">
            <BadgeCheck aria-hidden="true" /> Sellers
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "applications" ? (
        <ApplicationsPanel initialStatus={searchParams.get("status")} />
      ) : (
        <SellersPanel initialSearch={initialSearch} />
      )}
    </div>
  );
}

export default function AdminSellersPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-10 w-56 rounded-full" />
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-40 w-full rounded-[var(--radius)]" />
            ))}
          </div>
        </div>
      }
    >
      <AdminSellersContent />
    </Suspense>
  );
}
