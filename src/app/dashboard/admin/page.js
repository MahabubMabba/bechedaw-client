"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ClipboardCheck,
  Clock,
  DollarSign,
  Eye,
  Package,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Store,
  Truck,
  Users,
} from "lucide-react";
import PageHeader from "@/components/page-header";
import StatCard from "@/components/dashboard/stat-card";
import { RevenueAreaChart, STATUS_COLORS, StatusDonut, TrendBarChart } from "@/components/dashboard/charts";
import UserAvatar from "@/components/user-avatar";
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
  timeAgo,
} from "@/lib/utils";

const LISTING_STATUS_COLORS = {
  approved: "var(--chart-1)",
  pending: "var(--chart-5)",
  rejected: "var(--destructive)",
  sold: "var(--chart-4)",
};

const PAYMENT_DONUT_COLORS = {
  paid: "var(--chart-1)",
  unpaid: "var(--chart-5)",
  refunded: "var(--chart-4)",
  failed: "var(--destructive)",
};

const APPLICATION_STATUS = { pending: "warning", approved: "success", rejected: "danger" };

function AdminSkeleton() {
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
      <Skeleton className="h-72 w-full rounded-[var(--radius)]" />
    </div>
  );
}

function QuickLinkCard({ href, label, value, hint, icon: Icon, tone }) {
  const tones = {
    warning: "bg-warning-soft text-warning",
    info: "bg-info-soft text-info",
    danger: "bg-destructive/12 text-destructive",
    default: "bg-accent-soft text-primary",
  };
  return (
    <Link href={href} className="surface group flex items-center gap-4 p-4 transition-colors hover:border-accent">
      <span className={`grid size-11 shrink-0 place-items-center rounded-full ${tones[tone] || tones.default}`}>
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
        <p className="mt-0.5 font-display text-2xl font-semibold leading-tight">{value}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p>
      </div>
      <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
    </Link>
  );
}

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch("/api/admin/analytics");
      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Could not load platform analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <AdminSkeleton />;
  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Administration" title="Platform overview" />
        <ErrorState title="Could not load platform analytics" message={error} onRetry={load} />
      </div>
    );
  }

  const stats = data.stats;
  const trends = data.trends || [];
  const recent = data.recent || {};
  const recentOrders = recent.orders || [];
  const recentListings = recent.listings || [];
  const recentUsers = recent.users || [];
  const recentApplications = recent.applications || [];
  const popularCategories = data.popularCategories || [];
  const maxCategoryListings = Math.max(1, ...popularCategories.map((category) => category.listings));
  const hasRevenue = trends.some((month) => month.revenue > 0);
  const netRevenue = Number((stats.totalRevenue - stats.refundedAmount).toFixed(2));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Platform overview"
        description="How Bechedaw is doing right now — users, listings, moderation queues, orders and revenue, all in one view."
        actions={
          <>
            <Button variant="outline" onClick={load}>
              <RefreshCw aria-hidden="true" /> Refresh
            </Button>
            <Button asChild>
              <Link href="/dashboard/admin/listings?status=pending">
                <Store aria-hidden="true" /> Review listings
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Gross revenue"
          value={formatPrice(stats.totalRevenue)}
          hint={`Net after refunds: ${formatPrice(netRevenue)}`}
          icon={DollarSign}
          tone="success"
        />
        <StatCard
          label="Paid orders"
          value={stats.paidOrders.toLocaleString("en-US")}
          hint={`${stats.totalOrders} order${stats.totalOrders === 1 ? "" : "s"} placed in total`}
          icon={ShoppingBag}
        />
        <StatCard
          label="Registered users"
          value={stats.totalUsers.toLocaleString("en-US")}
          hint={`${stats.buyers} buyers · ${stats.sellersTotal} sellers · ${stats.admins} admins`}
          icon={Users}
          tone="info"
        />
        <StatCard
          label="Live listings"
          value={stats.activeListings.toLocaleString("en-US")}
          hint={`${stats.totalListings} total · ${stats.totalViews.toLocaleString("en-US")} views`}
          icon={Store}
          tone="warning"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <QuickLinkCard
          href="/dashboard/admin/sellers"
          label="Seller applications"
          value={stats.pendingSellerApplications.toLocaleString("en-US")}
          hint={`${stats.totalSellerApplications} submitted · ${stats.sellerApprovalRate}% approval rate`}
          icon={ClipboardCheck}
          tone="warning"
        />
        <QuickLinkCard
          href="/dashboard/admin/listings?status=pending"
          label="Listings to review"
          value={stats.pendingListings.toLocaleString("en-US")}
          hint={`${stats.rejectedListings} rejected · ${stats.pausedListings} paused by sellers`}
          icon={Clock}
          tone="info"
        />
        <QuickLinkCard
          href="/dashboard/admin/orders?paymentStatus=paid"
          label="Paid orders in progress"
          value={stats.pendingFulfilment.toLocaleString("en-US")}
          hint={`${stats.soldListings} listings sold · ${stats.featuredListings} featured`}
          icon={Truck}
          tone="default"
        />
        <QuickLinkCard
          href="/dashboard/admin/transactions?status=refunded"
          label="Refunded"
          value={formatPrice(stats.refundedAmount)}
          hint={`${stats.bannedUsers} banned account${stats.bannedUsers === 1 ? "" : "s"}`}
          icon={RotateCcw}
          tone="danger"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr] xl:items-start">
        <Card>
          <CardHeader>
            <CardTitle>Revenue over the last 12 months</CardTitle>
            <CardDescription>Paid orders grouped by the month payment was confirmed.</CardDescription>
          </CardHeader>
          <CardContent>
            {hasRevenue ? (
              <RevenueAreaChart data={trends} height={280} label="Revenue" />
            ) : (
              <EmptyState
                icon={DollarSign}
                title="No revenue recorded yet"
                description="Once buyers pay for listings through Stripe Checkout, monthly revenue will be charted here."
                className="border-0 shadow-none"
              />
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-1">
          <Card>
            <CardHeader>
              <CardTitle>Payment status</CardTitle>
              <CardDescription>All orders by payment state.</CardDescription>
            </CardHeader>
            <CardContent>
              <StatusDonut
                data={data.paymentStatusDistribution}
                colors={PAYMENT_DONUT_COLORS}
                labels={PAYMENT_STATUS_LABELS}
                height={180}
                emptyLabel="No orders yet."
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Listing moderation</CardTitle>
              <CardDescription>Every listing by review status.</CardDescription>
            </CardHeader>
            <CardContent>
              <StatusDonut
                data={data.listingStatusDistribution}
                colors={LISTING_STATUS_COLORS}
                labels={LISTING_STATUS_LABELS}
                height={180}
                emptyLabel="No listings yet."
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3 xl:items-start">
        <Card>
          <CardHeader>
            <CardTitle>Orders per month</CardTitle>
            <CardDescription>All orders created, paid or not.</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendBarChart data={trends} dataKey="orders" label="Orders" height={240} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>New listings per month</CardTitle>
            <CardDescription>Listings submitted by sellers.</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendBarChart data={trends} dataKey="listings" label="Listings" color="var(--chart-4)" height={240} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 xl:col-span-1">
          <CardHeader>
            <CardTitle>Popular categories</CardTitle>
            <CardDescription>Where listings and views concentrate.</CardDescription>
          </CardHeader>
          <CardContent>
            {popularCategories.length === 0 ? (
              <p className="rounded-[var(--radius)] border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
                No categories have listings yet.
              </p>
            ) : (
              <ul className="space-y-4">
                {popularCategories.map((category) => (
                  <li key={category.categoryId || category.name}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate font-medium text-foreground">{category.name}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {category.listings} listing{category.listings === 1 ? "" : "s"} · {category.views.toLocaleString("en-US")} views
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${Math.max(4, Math.round((category.listings / maxCategoryListings) * 100))}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr] xl:items-start">
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
            <div className="space-y-1.5">
              <CardTitle>Latest orders</CardTitle>
              <CardDescription>The five most recent orders across the marketplace.</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/admin/orders">
                All orders <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-0 pb-0 sm:px-0 sm:pb-0">
            {recentOrders.length === 0 ? (
              <div className="px-5 pb-6 sm:px-6 sm:pb-6">
                <EmptyState icon={Package} title="No orders yet" description="Orders will appear here as soon as buyers start checking out." className="border-0 shadow-none" />
              </div>
            ) : (
              <TableWrapper className="rounded-none border-0 border-t border-border shadow-none">
                <Table>
                  <THead>
                    <TR>
                      <TH>Order</TH>
                      <TH>Item</TH>
                      <TH>Buyer</TH>
                      <TH>Amount</TH>
                      <TH>Status</TH>
                      <TH>Payment</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {recentOrders.map((order) => (
                      <TR key={order.id}>
                        <TD className="whitespace-nowrap">
                          <span className="font-mono text-xs font-semibold text-foreground">{order.orderNumber}</span>
                          <span className="block text-[11px] text-muted-foreground">{formatDate(order.createdAt)}</span>
                        </TD>
                        <TD className="max-w-[13rem]">
                          <span className="block truncate font-medium text-foreground" title={order.listing?.title}>
                            {order.listing?.title || "Listing"}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">{order.seller?.name || "Seller"}</span>
                        </TD>
                        <TD className="max-w-[9rem]">
                          <span className="block truncate">{order.buyer?.name || "Buyer"}</span>
                        </TD>
                        <TD className="whitespace-nowrap font-semibold">{formatPrice(order.amount)}</TD>
                        <TD>
                          <StatusBadge status={order.status} label={statusLabel(order.status, ORDER_STATUS_LABELS)} />
                        </TD>
                        <TD>
                          <StatusBadge status={order.paymentStatus} label={statusLabel(order.paymentStatus, PAYMENT_STATUS_LABELS)} />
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
              <div className="space-y-1.5">
                <CardTitle>Seller applications</CardTitle>
                <CardDescription>Newest applications from buyers and signups.</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/admin/sellers">
                  Review <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {recentApplications.length === 0 ? (
                <p className="rounded-[var(--radius)] border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
                  No seller applications yet.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {recentApplications.map((application) => (
                    <li key={application.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-primary">
                        <Store className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{application.businessName}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {application.userName || "Applicant"} · {timeAgo(application.createdAt)}
                        </p>
                      </div>
                      <Badge variant={APPLICATION_STATUS[application.status] || "secondary"} className="shrink-0 capitalize">
                        {application.status}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
              <div className="space-y-1.5">
                <CardTitle>Newest members</CardTitle>
                <CardDescription>Recently registered accounts.</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/admin/users">
                  All users <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {recentUsers.length === 0 ? (
                <p className="rounded-[var(--radius)] border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
                  No users yet.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {recentUsers.map((user) => (
                    <li key={user.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <UserAvatar user={user} className="size-9" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                      <Badge variant={user.role === "admin" ? "default" : user.role === "seller" ? "accent" : "secondary"} className="shrink-0 capitalize">
                        {user.role}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
          <div className="space-y-1.5">
            <CardTitle>Latest listings</CardTitle>
            <CardDescription>The five most recently submitted listings.</CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/admin/listings">
              Moderate listings <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="px-0 pb-0 sm:px-0 sm:pb-0">
          {recentListings.length === 0 ? (
            <div className="px-5 pb-6 sm:px-6 sm:pb-6">
              <EmptyState icon={Store} title="No listings yet" description="New listings from sellers will appear here for review." className="border-0 shadow-none" />
            </div>
          ) : (
            <TableWrapper className="rounded-none border-0 border-t border-border shadow-none">
              <Table>
                <THead>
                  <TR>
                    <TH>Listing</TH>
                    <TH>Price</TH>
                    <TH>Status</TH>
                    <TH>Submitted</TH>
                    <TH className="text-right">Action</TH>
                  </TR>
                </THead>
                <TBody>
                  {recentListings.map((listing) => (
                    <TR key={listing.id}>
                      <TD className="max-w-[20rem]">
                        <span className="block truncate font-semibold text-foreground">{listing.title}</span>
                      </TD>
                      <TD className="whitespace-nowrap font-semibold">{formatPrice(listing.price)}</TD>
                      <TD>
                        <StatusBadge status={listing.status} label={statusLabel(listing.status, LISTING_STATUS_LABELS)} />
                      </TD>
                      <TD className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(listing.createdAt)}</TD>
                      <TD className="text-right">
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/dashboard/admin/listings?search=${encodeURIComponent(listing.title)}`}>
                            {listing.status === "pending" ? "Review" : "Open"}
                          </Link>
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
    </div>
  );
}
