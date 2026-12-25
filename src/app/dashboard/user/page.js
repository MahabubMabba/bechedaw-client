"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Heart, Package, Receipt, ShoppingBag, Star, Store } from "lucide-react";
import PageHeader from "@/components/page-header";
import StatCard from "@/components/dashboard/stat-card";
import { useAuth } from "@/components/auth-provider";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { TBody, TD, TH, THead, TR, Table, TableWrapper } from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import { formatDate, formatPrice, onImageError, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, resolveImage, statusLabel } from "@/lib/utils";

function Stars({ rating }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star key={value} className={`size-3.5 ${value <= rating ? "fill-[#c9a24b] text-[#c9a24b]" : "text-muted-foreground/40"}`} aria-hidden="true" />
      ))}
    </span>
  );
}

export default function BuyerOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch("/api/orders/overview");
      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Could not load your overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    apiFetch("/api/seller-applications/me")
      .then((result) => setApplication(result.application))
      .catch(() => setApplication(null));
  }, [load]);

  const stats = data?.stats;
  const recentOrders = data?.recentOrders || [];
  const recentReviews = data?.recentReviews || [];
  const firstName = (user?.name || "there").split(" ")[0];
  const pendingApplication = application?.status === "pending";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Buyer dashboard"
        title={`Welcome back, ${firstName}`}
        description="Track your orders, manage your wishlist and keep an eye on the things you've reviewed."
        actions={
          <>
            <Button asChild>
              <Link href="/listings">
                <ShoppingBag aria-hidden="true" /> Browse listings
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/dashboard/user/orders">
                My orders <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </>
        }
      />

      {pendingApplication ? (
        <div className="surface flex flex-col gap-3 border-warning/40 bg-warning-soft/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-warning-soft text-warning">
              <Store className="size-[18px]" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg font-semibold">Your seller application is under review</p>
              <p className="text-sm text-muted-foreground text-pretty">
                You applied for “{application.businessName}”. An admin will approve or reject it soon — you&apos;ll get a notification either way.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link href="/dashboard/user/become-seller">View application</Link>
          </Button>
        </div>
      ) : null}

      {error ? (
        <ErrorState title="Could not load your overview" message={error} onRetry={load} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total orders" value={stats ? stats.totalOrders.toLocaleString("en-US") : "—"} icon={Package} loading={loading} hint="All orders you have placed" />
            <StatCard label="Active orders" value={stats ? stats.activeOrders.toLocaleString("en-US") : "—"} icon={Clock} tone="info" loading={loading} hint="Pending, confirmed or shipped" />
            <StatCard label="Total spent" value={stats ? formatPrice(stats.totalSpent) : "—"} icon={Receipt} tone="success" loading={loading} hint="Paid orders only" />
            <StatCard label="Wishlist" value={stats ? stats.wishlistCount.toLocaleString("en-US") : "—"} icon={Heart} tone="warning" loading={loading} hint="Items you've saved" />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr] xl:items-start">
            <Card>
              <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
                <CardTitle>Recent orders</CardTitle>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/dashboard/user/orders">
                    View all <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="px-0 pb-0 sm:px-0 sm:pb-0">
                {loading ? (
                  <div className="space-y-3 px-5 pb-5 sm:px-6 sm:pb-6">
                    {Array.from({ length: 3 }).map((_, index) => (
                      <Skeleton key={index} className="h-14 w-full" />
                    ))}
                  </div>
                ) : recentOrders.length === 0 ? (
                  <div className="px-5 pb-6 sm:px-6 sm:pb-6">
                    <EmptyState
                      icon={ShoppingBag}
                      title="No orders yet"
                      description="When you buy something, it will show up here so you can track delivery and leave a review."
                      action={
                        <Button asChild>
                          <Link href="/listings">Start browsing</Link>
                        </Button>
                      }
                      className="border-0 shadow-none"
                    />
                  </div>
                ) : (
                  <TableWrapper className="rounded-none border-0 border-t border-border shadow-none">
                    <Table>
                      <THead>
                        <TR>
                          <TH>Item</TH>
                          <TH>Placed</TH>
                          <TH>Total</TH>
                          <TH>Status</TH>
                          <TH>Payment</TH>
                          <TH className="text-right">Action</TH>
                        </TR>
                      </THead>
                      <TBody>
                        {recentOrders.map((order) => (
                          <TR key={order.id}>
                            <TD className="max-w-[16rem]">
                              <Link href={`/dashboard/user/orders/${order.id}`} className="flex items-center gap-3 group">
                                <img
                                  src={resolveImage(order.listing?.image)}
                                  alt=""
                                  onError={onImageError()}
                                  className="size-11 shrink-0 rounded-[calc(var(--radius)-5px)] border border-border object-cover"
                                />
                                <span className="min-w-0">
                                  <span className="block truncate font-semibold text-foreground group-hover:text-primary">{order.listing?.title}</span>
                                  <span className="block truncate text-xs text-muted-foreground">{order.orderNumber}</span>
                                </span>
                              </Link>
                            </TD>
                            <TD className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(order.createdAt)}</TD>
                            <TD className="whitespace-nowrap font-semibold">{formatPrice(order.amount)}</TD>
                            <TD>
                              <StatusBadge status={order.status} label={statusLabel(order.status, ORDER_STATUS_LABELS)} />
                            </TD>
                            <TD>
                              <StatusBadge status={order.paymentStatus} label={statusLabel(order.paymentStatus, PAYMENT_STATUS_LABELS)} />
                            </TD>
                            <TD className="text-right">
                              <Button asChild variant="ghost" size="sm">
                                <Link href={`/dashboard/user/orders/${order.id}`}>Details</Link>
                              </Button>
                            </TD>
                          </TR>
                        ))}
                      </TBody>
                    </Table>
                  </TableWrapper>
                )}
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
                  <CardTitle>Your latest reviews</CardTitle>
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/dashboard/user/reviews">
                      All reviews <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="space-y-3">
                      <Skeleton className="h-20 w-full" />
                      <Skeleton className="h-20 w-full" />
                    </div>
                  ) : recentReviews.length === 0 ? (
                    <div className="rounded-[var(--radius)] border border-dashed border-border p-5 text-center">
                      <Star className="mx-auto size-5 text-muted-foreground" aria-hidden="true" />
                      <p className="mt-2 text-sm font-semibold">No reviews yet</p>
                      <p className="mt-1 text-xs text-muted-foreground text-pretty">
                        Once an order is delivered, you can rate your seller once from the order page.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-4">
                      {recentReviews.map((review) => (
                        <li key={review.id} className="rounded-[var(--radius)] border border-border bg-background/60 p-4">
                          <div className="flex items-center justify-between gap-2">
                            <Stars rating={review.rating} />
                            <span className="text-[11px] text-muted-foreground">{formatDate(review.createdAt)}</span>
                          </div>
                          <p className="mt-2 line-clamp-3 text-sm text-foreground/85 text-pretty">{review.comment}</p>
                          {review.listingTitle ? <p className="mt-2 truncate text-xs text-muted-foreground">On “{review.listingTitle}”</p> : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              {user?.role === "user" && !pendingApplication ? (
                <div className="relative overflow-hidden rounded-[var(--radius)] bg-[var(--brand-ink)] p-6 text-[var(--brand-ink-foreground)]">
                  <div aria-hidden="true" className="grain pointer-events-none absolute inset-0 opacity-30" />
                  <div className="relative">
                    <Badge className="border-white/20 bg-white/10 text-white">Sell on Bechedaw</Badge>
                    <h2 className="mt-3 font-display text-2xl font-semibold leading-tight text-white">Got something to pass on?</h2>
                    <p className="mt-2 text-sm text-[var(--brand-ink-muted)] text-pretty">
                      Apply for a seller account. Once an admin approves it, you can publish listings and track sales from your own dashboard.
                    </p>
                    <Button asChild className="mt-5 bg-[#f1f2ec] text-[#252925] hover:bg-white">
                      <Link href="/dashboard/user/become-seller">
                        Become a seller <ArrowRight aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
