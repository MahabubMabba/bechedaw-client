"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Ban, Eye, Search, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import Pagination from "@/components/pagination";
import ConfirmDialog from "@/components/confirm-dialog";
import UserAvatar from "@/components/user-avatar";
import { useAuth } from "@/components/auth-provider";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { TBody, TD, TH, THead, TR, Table, TableWrapper } from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import {
  formatDate,
  formatDateTime,
  formatPrice,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  statusLabel,
} from "@/lib/utils";

const ROLE_OPTIONS = [
  { value: "all", label: "All roles" },
  { value: "user", label: "Buyers" },
  { value: "seller", label: "Sellers" },
  { value: "admin", label: "Admins" },
];

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "banned", label: "Banned" },
];

function RoleBadge({ user }) {
  if (user.role === "admin") {
    return (
      <Badge variant="default">
        <ShieldCheck aria-hidden="true" /> Admin
      </Badge>
    );
  }
  if (user.role === "seller") {
    return (
      <span className="flex flex-wrap items-center gap-1.5">
        <Badge variant="accent">Seller</Badge>
        {user.sellerStatus ? (
          <Badge variant={user.sellerStatus === "approved" ? "success" : user.sellerStatus === "rejected" ? "danger" : "warning"}>
            {user.sellerStatus === "approved" ? "Approved" : user.sellerStatus === "rejected" ? "Rejected" : "Pending"}
          </Badge>
        ) : null}
      </span>
    );
  }
  return <Badge variant="secondary">Buyer</Badge>;
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [detailTarget, setDetailTarget] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const [banTarget, setBanTarget] = useState(null);
  const [banReason, setBanReason] = useState("");
  const [banning, setBanning] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null); // { type: "promote" | "unban", user }
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "12" });
      if (role !== "all") params.set("role", role);
      if (status !== "all") params.set("status", status);
      if (search) params.set("search", search);
      const result = await apiFetch(`/api/admin/users?${params.toString()}`);
      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [page, role, status, search]);

  useEffect(() => {
    load();
  }, [load]);

  function changeRole(next) {
    setRole(next);
    setPage(1);
  }

  function changeStatus(next) {
    setStatus(next);
    setPage(1);
  }

  function submitSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function openDetail(user) {
    setDetailTarget(user);
    setDetail(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const result = await apiFetch(`/api/admin/users/${user.id}`);
      setDetail(result);
    } catch (requestError) {
      setDetailError(requestError?.message || "Could not load this user.");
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

  async function submitBan(event) {
    event.preventDefault();
    if (!banTarget) return;
    if (banReason.trim().length > 300) {
      toast.error("Reason must be 300 characters or fewer");
      return;
    }
    setBanning(true);
    try {
      const result = await apiFetch(`/api/admin/users/${banTarget.id}/ban`, {
        method: "PATCH",
        body: { isBanned: true, reason: banReason.trim() },
      });
      toast.success(result.message || "User banned", { description: `${banTarget.name} can no longer sign in or use the marketplace.` });
      setBanTarget(null);
      setBanReason("");
      await load();
    } catch (requestError) {
      toast.error(requestError?.message || "Could not ban this user");
    } finally {
      setBanning(false);
    }
  }

  async function confirmAction() {
    if (!confirmTarget) return;
    const { type, user } = confirmTarget;
    setConfirming(true);
    try {
      if (type === "promote") {
        const result = await apiFetch(`/api/admin/users/${user.id}/promote`, { method: "PATCH" });
        toast.success(result.message || "User promoted to seller");
      } else {
        const result = await apiFetch(`/api/admin/users/${user.id}/ban`, {
          method: "PATCH",
          body: { isBanned: false, reason: "" },
        });
        toast.success(result.message || "User unbanned");
      }
      setConfirmTarget(null);
      await load();
      if (detailTarget?.id === user.id) openDetail(user);
    } catch (requestError) {
      toast.error(requestError?.message || "Could not complete this action");
      setConfirmTarget(null);
    } finally {
      setConfirming(false);
    }
  }

  const users = data?.items || [];
  const filtersActive = role !== "all" || status !== "all" || Boolean(search);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Users"
        description="Every account on Bechedaw. View details and order history, promote trusted buyers to sellers, or suspend accounts that break the rules."
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={submitSearch} role="search" className="flex flex-1 items-center gap-2 lg:max-w-md">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by name or email…"
              aria-label="Search users"
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={role} onChange={(event) => changeRole(event.target.value)} aria-label="Filter by role" className="w-36">
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select value={status} onChange={(event) => changeStatus(event.target.value)} aria-label="Filter by account status" className="w-36">
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {error ? (
        <ErrorState title="Could not load users" message={error} onRetry={load} />
      ) : loading ? (
        <div className="surface space-y-3 p-5">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title={filtersActive ? "No users match these filters" : "No users yet"}
          description={filtersActive ? "Try a different role, status or search term." : "Registered accounts will appear here."}
          action={
            filtersActive ? (
              <Button
                variant="outline"
                onClick={() => {
                  changeRole("all");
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
                  <TH>User</TH>
                  <TH>Role</TH>
                  <TH>Account</TH>
                  <TH>Orders</TH>
                  <TH>Total spent</TH>
                  <TH>Joined</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {users.map((user) => {
                  const isSelf = currentUser?.id === user.id;
                  const canPromote = user.role !== "admin" && !(user.role === "seller" && user.sellerStatus === "approved");
                  const canBan = user.role !== "admin" && !isSelf;
                  return (
                    <TR key={user.id}>
                      <TD className="min-w-[15rem]">
                        <div className="flex items-center gap-3">
                          <UserAvatar user={user} className="size-9" />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openDetail(user)}
                              className="block max-w-[14rem] cursor-pointer truncate text-left font-semibold text-foreground hover:text-primary"
                            >
                              {user.name}
                              {isSelf ? <span className="ml-1.5 text-xs font-normal text-muted-foreground">(you)</span> : null}
                            </button>
                            <span className="block max-w-[14rem] truncate text-xs text-muted-foreground">{user.email}</span>
                          </div>
                        </div>
                      </TD>
                      <TD>
                        <RoleBadge user={user} />
                      </TD>
                      <TD>
                        {user.isBanned ? (
                          <Badge variant="danger">Banned</Badge>
                        ) : (
                          <Badge variant="success">Active</Badge>
                        )}
                      </TD>
                      <TD className="whitespace-nowrap">{user.orderCount ?? 0}</TD>
                      <TD className="whitespace-nowrap font-semibold">{formatPrice(user.totalSpent ?? 0)}</TD>
                      <TD className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(user.createdAt)}</TD>
                      <TD>
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon-sm" onClick={() => openDetail(user)} aria-label={`View ${user.name}`} title="View details">
                            <Eye aria-hidden="true" />
                          </Button>
                          {canPromote ? (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => setConfirmTarget({ type: "promote", user })}
                              aria-label={`Promote ${user.name} to seller`}
                              title="Promote to approved seller"
                              className="text-primary hover:text-primary"
                            >
                              <ShieldCheck aria-hidden="true" />
                            </Button>
                          ) : null}
                          {canBan ? (
                            user.isBanned ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setConfirmTarget({ type: "unban", user })}
                                aria-label={`Unban ${user.name}`}
                                className="text-success hover:text-success"
                              >
                                Unban
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => {
                                  setBanTarget(user);
                                  setBanReason("");
                                }}
                                aria-label={`Ban ${user.name}`}
                                title="Ban user"
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <Ban aria-hidden="true" />
                              </Button>
                            )
                          ) : null}
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </TableWrapper>
          {data?.pagination ? <Pagination pagination={data.pagination} onPageChange={setPage} /> : null}
        </>
      )}

      {/* ------------------------------ Detail dialog ----------------------------- */}
      <Dialog open={Boolean(detailTarget)} onOpenChange={closeDetail}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{detailTarget?.name}</DialogTitle>
            <DialogDescription>{detailTarget?.email}</DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : detailError ? (
            <ErrorState title="Could not load user" message={detailError} onRetry={() => detailTarget && openDetail(detailTarget)} />
          ) : detail ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <RoleBadge user={detail.user} />
                {detail.user.isBanned ? <Badge variant="danger">Banned</Badge> : <Badge variant="success">Active</Badge>}
                <span className="text-xs text-muted-foreground">Joined {formatDateTime(detail.user.createdAt)}</span>
              </div>

              <dl className="grid gap-3 rounded-[var(--radius)] border border-border bg-background/50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Phone</dt>
                  <dd className="mt-0.5">{detail.user.phone || "—"}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Address</dt>
                  <dd className="mt-0.5 text-pretty">{detail.user.address || "—"}</dd>
                </div>
                {detail.user.role === "seller" ? (
                  <>
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Business name</dt>
                      <dd className="mt-0.5 font-medium">{detail.user.businessName || "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Listings</dt>
                      <dd className="mt-0.5 font-medium">{detail.listingCount}</dd>
                    </div>
                  </>
                ) : null}
              </dl>

              <div>
                <h3 className="mb-2 text-sm font-semibold">Recent orders</h3>
                {detail.orders?.length ? (
                  <ul className="divide-y divide-border rounded-[var(--radius)] border border-border">
                    {detail.orders.map((order) => (
                      <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{order.listing?.title || "Listing"}</p>
                          <p className="text-xs text-muted-foreground">
                            {order.orderNumber} · {formatDate(order.createdAt)}
                            {order.buyerId === detail.user.id ? " · as buyer" : order.sellerId === detail.user.id ? " · as seller" : ""}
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
                ) : (
                  <p className="rounded-[var(--radius)] border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                    No orders yet.
                  </p>
                )}
              </div>

              {detail.applications?.length ? (
                <div>
                  <h3 className="mb-2 text-sm font-semibold">Seller applications</h3>
                  <ul className="divide-y divide-border rounded-[var(--radius)] border border-border">
                    {detail.applications.map((application) => (
                      <li key={application.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{application.businessName}</p>
                          <p className="text-xs text-muted-foreground">
                            {application.origin === "signup" ? "Seller signup" : application.origin === "upgrade" ? "Buyer upgrade" : "Admin promotion"} ·{" "}
                            {formatDate(application.createdAt)}
                          </p>
                        </div>
                        <Badge
                          variant={application.status === "approved" ? "success" : application.status === "rejected" ? "danger" : "warning"}
                          className="capitalize"
                        >
                          {application.status}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <DialogFooter>
                {detail.user.role !== "admin" && !(detail.user.role === "seller" && detail.user.sellerStatus === "approved") ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      const target = detail.user;
                      closeDetail(false);
                      setConfirmTarget({ type: "promote", user: target });
                    }}
                  >
                    <ShieldCheck aria-hidden="true" /> Promote to seller
                  </Button>
                ) : null}
                {detail.user.role !== "admin" && detail.user.id !== currentUser?.id ? (
                  detail.user.isBanned ? (
                    <Button
                      variant="outline"
                      onClick={() => {
                        const target = detail.user;
                        closeDetail(false);
                        setConfirmTarget({ type: "unban", user: target });
                      }}
                    >
                      Unban account
                    </Button>
                  ) : (
                    <Button
                      variant="destructive"
                      onClick={() => {
                        const target = detail.user;
                        closeDetail(false);
                        setBanTarget(target);
                        setBanReason("");
                      }}
                    >
                      <Ban aria-hidden="true" /> Ban account
                    </Button>
                  )
                ) : null}
                {detail.user.role === "seller" ? (
                  <Button asChild variant="ghost">
                    <Link href={`/dashboard/admin/sellers?search=${encodeURIComponent(detail.user.email)}`}>Open in sellers</Link>
                  </Button>
                ) : null}
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* -------------------------------- Ban dialog ------------------------------- */}
      <Dialog
        open={Boolean(banTarget)}
        onOpenChange={(open) => {
          if (!open && !banning) {
            setBanTarget(null);
            setBanReason("");
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Ban {banTarget?.name}?</DialogTitle>
            <DialogDescription>
              Banned users are signed out immediately and cannot sign in, buy or sell. Their listings stay in the database but they can no longer
              access their account. You can unban them at any time.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitBan} className="space-y-4">
            <Field label="Reason (optional)" htmlFor="ban-reason" hint="Shared with the user in their notification and shown on their account.">
              <Textarea
                id="ban-reason"
                value={banReason}
                onChange={(event) => setBanReason(event.target.value)}
                rows={3}
                maxLength={300}
                placeholder="e.g. Repeatedly listed counterfeit items after warnings."
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBanTarget(null)} disabled={banning}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={banning}>
                {banning ? "Banning…" : "Ban user"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => {
          if (!open && !confirming) setConfirmTarget(null);
        }}
        title={
          confirmTarget?.type === "promote"
            ? `Promote ${confirmTarget.user.name} to an approved seller?`
            : `Unban ${confirmTarget?.user.name}?`
        }
        description={
          confirmTarget?.type === "promote"
            ? "Their account becomes an approved seller immediately — they can create listings without a separate application. Any pending application is marked approved and they are notified."
            : "Their account becomes active again and they can sign in, shop and sell as before. They are notified that their account was reinstated."
        }
        confirmLabel={confirmTarget?.type === "promote" ? "Promote to seller" : "Unban account"}
        destructive={confirmTarget?.type !== "promote"}
        onConfirm={confirmAction}
        loading={confirming}
      />
    </div>
  );
}
