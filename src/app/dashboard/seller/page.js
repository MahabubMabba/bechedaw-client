"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  ListPlus,
  Package,
  PauseCircle,
  ShoppingBag,
  Store,
  Truck,
} from "lucide-react";
import PageHeader from "@/components/page-header";
import StatCard from "@/components/dashboard/stat-card";
import { RevenueAreaChart, STATUS_COLORS, StatusDonut } from "@/components/dashboard/charts";
import { SellerPendingView, SellerRejectedView } from "@/components/dashboard/seller-status";
import { useAuth } from "@/components/auth-provider";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { TBody, TD, TH, THead, TR, Table, TableWrapper } from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import {
  formatDate,
  formatPrice,
  LISTING_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  statusLabel,
} from "@/lib/utils";

const LISTING_STATUS_COLORS = {
  approved: "var(--chart-1)",
  pending: "var(--chart-5)",
  rejected: "var(--destructive)",
  sold: "var(--chart-4)",
};

const ORDER_STATUS_COLORS = {
  confirmed: "var(--chart-2)",
  shipped: "var(--chart-4)",
  delivered: "var(--chart-1)",
  refunded: "var(--destructive)",
  pending: "var(--chart-5)",
  cancelled: "var(--chart-3)",
};

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-72 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-[var(--radius)]" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Skeleton className="h-80 w-full rounded-[var(--radius)]" />
        <Skeleton className="h-80 w-full rounded-[var(--radius)]" />
      </div>
    </div>
  );
}

export default function SellerDashboardPage() {
  const { user, isFresh } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const approved = user?.role === "seller" && user?.sellerStatus === "approved";

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch("/api/seller/analytics");
      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Could not load your seller analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!approved) return;
    load();
  }, [approved, load]);

  // Pending and rejected seller signups only see their application status until an admin decides.
  if (user?.role === "seller" && user?.sellerStatus !== "approved") {
    return user.sellerStatus === "rejected" ? <SellerRejectedView /> : <SellerPendingView />;
  }

  if (!approved) {
    return <DashboardSkeleton />;
  }

  const stats = data?.stats;
  const recentOrders = data?.recentOrders || [];
  const topListings = data?.topListings || [];
  const monthlyRevenue = data?.monthlyRevenue || [];
  const firstName = (user?.name || "there").split(" ")[0];
  const hasRevenue = monthlyRevenue.some((month) => month.revenue > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Seller dashboard"
        title={`Welcome back, ${firstName}`}
        description="Track how your listings are performing, keep orders moving and see what's selling."
        actions={
          <>
            <Button asChild>
              <Link href="/dashboard/seller/listings/create">
                <ListPlus aria-hidden="true" /> Create listing
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/dashboard/seller/sales">
                Sales &amp; orders <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </>
        }
      />

      {!isFresh ? (
        <p className="rounded-[var(--radius)] border border-warning/40 bg-warning-soft/50 px-4 py-3 text-xs text-foreground">
          Your account details may be out of date. Refresh the page if your seller status or listings look wrong.
        </p>
      ) : null}

      {error ? (
        <ErrorState title="Could not load seller analytics" message={error} onRetry={load} />
      ) : loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          {stats.pendingShipments > 0 ? (
            <div className="surface flex flex-col gap-3 border-warning/40 bg-warning-soft/60 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-warning-soft text-warning">
                  <Truck className="size-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-lg font-semibold">
                    {stats.pendingShipments} paid order{stats.pendingShipments === 1 ? "" : "s"} waiting to ship
                  </p>
                  <p className="text-sm text-muted-foreground text-pretty">
                    Buyers have paid — mark these as shipped so they know their item is on the way.
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" size="sm" className="shrink-0">
                <Link href="/dashboard/seller/sales?status=confirmed">View orders to ship</Link>
              </Button>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total revenue"
              value={formatPrice(stats.totalRevenue)}
              hint={`${stats.totalOrders} paid order${stats.totalOrders === 1 ? "" : "s"}`}
              icon={DollarSign}
              tone="success"
            />
            <StatCard
              label="Active listings"
              value={stats.activeListings.toLocaleString("en-US")}
              hint={`${stats.totalListings} listing${stats.totalListings === 1 ? "" : "s"} in total`}
              icon={Store}
            />
            <StatCard
              label="Pending shipments"
              value={stats.pendingShipments.toLocaleString("en-US")}
              hint={`${stats.shippedOrders} shipped · ${stats.deliveredOrders} delivered`}
              icon={Truck}
              tone="warning"
            />
            <StatCard
              label="Total views"
              value={stats.totalViews.toLocaleString("en-US")}
              hint="Across all of your listings"
              icon={Eye}
              tone="info"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Link
              href="/dashboard/seller/listings?status=pending"
              className="surface flex items-center gap-4 p-4 transition-colors hover:border-accent"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-warning-soft text-warning">
                <Clock className="size-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">In review</p>
                <p className="font-display text-2xl font-semibold leading-tight">{stats.pendingListings}</p>
              </div>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
            <Link
              href="/dashboard/seller/listings?status=approved"
              className="surface flex items-center gap-4 p-4 transition-colors hover:border-accent"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-info-soft text-info">
                <PauseCircle className="size-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Paused</p>
                <p className="font-display text-2xl font-semibold leading-tight">{stats.pausedListings}</p>
              </div>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
            <Link
              href="/dashboard/seller/listings?status=rejected"
              className="surface flex items-center gap-4 p-4 transition-colors hover:border-accent"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-destructive/12 text-destructive">
                <Package className="size-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Needs changes</p>
                <p className="font-display text-2xl font-semibold leading-tight">{stats.rejectedListings}</p>
              </div>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
            <Link
              href="/dashboard/seller/listings?status=sold"
              className="surface flex items-center gap-4 p-4 transition-colors hover:border-accent"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-success-soft text-success">
                <CheckCircle2 className="size-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Sold</p>
                <p className="font-display text-2xl font-semibold leading-tight">{stats.soldListings}</p>
              </div>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr] xl:items-start">
            <Card>
              <CardHeader>
                <CardTitle>Revenue over the last 12 months</CardTitle>
                <CardDescription>Based on paid orders, by the month payment was confirmed.</CardDescription>
              </CardHeader>
              <CardContent>
                {hasRevenue ? (
                  <RevenueAreaChart data={monthlyRevenue} height={280} label="Revenue" />
                ) : (
                  <EmptyState
                    icon={DollarSign}
                    title="No paid orders yet"
                    description="Once a buyer pays for one of your listings, your monthly revenue will appear here."
                    className="border-0 shadow-none"
                    action={
                      <Button asChild size="sm">
                        <Link href="/dashboard/seller/listings/create">Create a listing</Link>
                      </Button>
                    }
                  />
                )}
              </CardContent>
            </Card>

            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-1">
              <Card>
                <CardHeader>
                  <CardTitle>Listing status</CardTitle>
                  <CardDescription>Where all of your listings stand right now.</CardDescription>
                </CardHeader>
                <CardContent>
                  <StatusDonut
                    data={data.listingStatusDistribution}
                    colors={LISTING_STATUS_COLORS}
                    labels={LISTING_STATUS_LABELS}
                    height={190}
                    emptyLabel="Create your first listing to see its status here."
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Paid orders</CardTitle>
                  <CardDescription>Fulfilment status of your paid orders.</CardDescription>
                </CardHeader>
                <CardContent>
                  <StatusDonut
                    data={data.orderStatusDistribution}
                    colors={ORDER_STATUS_COLORS}
                    labels={ORDER_STATUS_LABELS}
                    height={190}
                    emptyLabel="Paid orders will show up here."
                  />
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1fr_1.25fr] xl:items-start">
            <Card>
              <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
                <div className="space-y-1.5">
                  <CardTitle>Top listings</CardTitle>
                  <CardDescription>Your best sellers by revenue.</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="px-0 pb-0 sm:px-0 sm:pb-0">
                {topListings.length === 0 ? (
                  <div className="px-5 pb-6 sm:px-6 sm:pb-6">
                    <EmptyState
                      icon={ShoppingBag}
                      title="No sales yet"
                      description="When a listing sells, it will be ranked here by revenue."
                      className="border-0 shadow-none"
                    />
                  </div>
                ) : (
                  <ul className="divide-y divide-border border-t border-border">
                    {topListings.map((item, index) => (
                      <li key={item.listingId || item.title} className="flex items-center gap-4 px-5 py-3.5 sm:px-6">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft font-display text-sm font-semibold text-primary">
                          {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-foreground">{item.title || "Listing"}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.orders} order{item.orders === 1 ? "" : "s"}
                          </p>
                        </div>
                        <span className="shrink-0 font-display text-lg font-semibold">{formatPrice(item.revenue)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
                <div className="space-y-1.5">
                  <CardTitle>Recent orders</CardTitle>
                  <CardDescription>The latest orders placed for your listings.</CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/dashboard/seller/sales">
                    View all <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="px-0 pb-0 sm:px-0 sm:pb-0">
                {recentOrders.length === 0 ? (
                  <div className="px-5 pb-6 sm:px-6 sm:pb-6">
                    <EmptyState
                      icon={Package}
                      title="No orders yet"
                      description="Orders for your listings will appear here, including unpaid checkouts."
                      className="border-0 shadow-none"
                    />
                  </div>
                ) : (
                  <TableWrapper className="rounded-none border-0 border-t border-border shadow-none">
                    <Table>
                      <THead>
                        <TR>
                          <TH>Item</TH>
                          <TH>Buyer</TH>
                          <TH>Total</TH>
                          <TH>Status</TH>
                          <TH className="text-right">Placed</TH>
                        </TR>
                      </THead>
                      <TBody>
                        {recentOrders.map((order) => (
                          <TR key={order.id}>
                            <TD className="max-w-[15rem]">
                              <p className="truncate font-semibold text-foreground">{order.listing?.title || "Listing"}</p>
                              <p className="truncate text-xs text-muted-foreground">{order.orderNumber}</p>
                            </TD>
                            <TD className="whitespace-nowrap">
                              <span className="block max-w-[9rem] truncate">{order.buyer?.name || "Buyer"}</span>
                            </TD>
                            <TD className="whitespace-nowrap font-semibold">{formatPrice(order.amount)}</TD>
                            <TD>
                              <div className="flex flex-wrap gap-1.5">
                                <StatusBadge status={order.status} label={statusLabel(order.status, ORDER_STATUS_LABELS)} />
                                <StatusBadge
                                  status={order.paymentStatus}
                                  label={statusLabel(order.paymentStatus, PAYMENT_STATUS_LABELS)}
                                />
                              </div>
                            </TD>
                            <TD className="whitespace-nowrap text-right text-xs text-muted-foreground">{formatDate(order.createdAt)}</TD>
                          </TR>
                        ))}
                      </TBody>
                    </Table>
                  </TableWrapper>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline">Tip</Badge>
            <span>
              Editing an approved listing sends it back for admin review. Pause a listing instead if you just want to hide it for a while.
            </span>
          </div>
        </>
      )}
    </div>
  );
}
