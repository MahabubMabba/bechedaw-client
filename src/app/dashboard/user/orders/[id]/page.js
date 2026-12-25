"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Package,
  RotateCcw,
  Star,
  Store,
  Truck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/confirm-dialog";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, ErrorState, Skeleton } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import {
  cn,
  conditionLabel,
  formatDateTime,
  formatPrice,
  onImageError,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  resolveImage,
  statusLabel,
} from "@/lib/utils";

function TimelineStep({ icon: Icon, title, date, description, state }) {
  return (
    <li className="relative flex gap-4 pb-6 last:pb-0">
      <span
        className={cn(
          "relative z-10 grid size-9 shrink-0 place-items-center rounded-full border",
          state === "done" && "border-success/30 bg-success-soft text-success",
          state === "current" && "border-accent/40 bg-accent-soft text-primary",
          state === "upcoming" && "border-border bg-secondary text-muted-foreground",
          state === "danger" && "border-destructive/30 bg-destructive/12 text-destructive"
        )}
      >
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 pt-1">
        <p className={cn("text-sm font-semibold", state === "upcoming" ? "text-muted-foreground" : "text-foreground")}>{title}</p>
        {date ? <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(date)}</p> : null}
        {description ? <p className="mt-1 text-xs text-muted-foreground text-pretty">{description}</p> : null}
      </div>
    </li>
  );
}

function RatingPicker({ value, onChange, error }) {
  const [hover, setHover] = useState(0);
  const active = hover || value;
  const labels = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Very good", 5: "Excellent" };
  return (
    <div>
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star === 1 ? "" : "s"}`}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(0)}
            onClick={() => onChange(star)}
            className="cursor-pointer rounded-full p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Star className={cn("size-7", star <= active ? "fill-[#c9a24b] text-[#c9a24b]" : "text-muted-foreground/40")} aria-hidden="true" />
          </button>
        ))}
        <span className="ml-2 text-sm font-medium text-muted-foreground">{active ? labels[active] : "Select a rating"}</span>
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default function BuyerOrderDetailPage() {
  const params = useParams();
  const orderId = params?.id;
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [reviewErrors, setReviewErrors] = useState({});
  const [submittingReview, setSubmittingReview] = useState(false);

  const load = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch(`/api/orders/${orderId}`);
      setOrder(result.order);
    } catch (requestError) {
      setError(requestError?.message || "Could not load this order.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleConfirmDelivery() {
    setConfirming(true);
    try {
      const result = await apiFetch(`/api/orders/${order.id}/confirm-delivery`, { method: "POST" });
      toast.success(result.message || "Delivery confirmed");
      setConfirmOpen(false);
      await load();
    } catch (requestError) {
      toast.error(requestError?.message || "Could not confirm delivery");
      setConfirmOpen(false);
      await load();
    } finally {
      setConfirming(false);
    }
  }

  async function handleCancel() {
    setCancelling(true);
    try {
      await apiFetch(`/api/orders/${order.id}/cancel`, { method: "POST" });
      toast.success("Order cancelled", { description: "No payment was taken for this order." });
      setCancelOpen(false);
      await load();
    } catch (requestError) {
      toast.error(requestError?.message || "Could not cancel this order");
      setCancelOpen(false);
      await load();
    } finally {
      setCancelling(false);
    }
  }

  function openReview() {
    setRating(0);
    setComment("");
    setReviewErrors({});
    setReviewOpen(true);
  }

  async function handleReviewSubmit(event) {
    event.preventDefault();
    const next = {};
    if (!rating) next.rating = "Choose a rating from 1 to 5 stars";
    if (comment.trim().length < 5) next.comment = "Write at least 5 characters";
    if (comment.trim().length > 1000) next.comment = "Review must be 1000 characters or fewer";
    setReviewErrors(next);
    if (Object.keys(next).length) return;

    setSubmittingReview(true);
    try {
      await apiFetch("/api/reviews", {
        method: "POST",
        body: { orderId: order.id, rating, comment: comment.trim() },
      });
      toast.success("Thank you for your review");
      setReviewOpen(false);
      await load();
    } catch (requestError) {
      toast.error(requestError?.message || "Could not submit your review");
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-72 max-w-full" />
        <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
          <div className="space-y-6">
            <Skeleton className="h-44 w-full rounded-[var(--radius)]" />
            <Skeleton className="h-72 w-full rounded-[var(--radius)]" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-64 w-full rounded-[var(--radius)]" />
            <Skeleton className="h-52 w-full rounded-[var(--radius)]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost" size="sm">
          <Link href="/dashboard/user/orders">
            <ArrowLeft aria-hidden="true" /> Back to my orders
          </Link>
        </Button>
        <ErrorState
          title="Could not load this order"
          message={error || "This order may not exist or belongs to another account."}
          onRetry={load}
        />
      </div>
    );
  }

  const canConfirm = order.status === "shipped" && order.paymentStatus === "paid";
  const canPay = order.status === "pending" && order.paymentStatus === "unpaid";
  const canCancel = canPay;
  const canReview = order.status === "delivered" && order.paymentStatus === "paid" && !order.review;
  const address = order.shippingAddress || {};
  const timeline = order.timeline || {};

  const cancelled = ["cancelled", "refunded"].includes(order.status);
  const timelineSteps = cancelled
    ? [
        { icon: Clock, title: "Order placed", date: timeline.createdAt, description: "Checkout started.", state: "done" },
        order.status === "refunded"
          ? { icon: RotateCcw, title: "Payment refunded", date: timeline.refundedAt, description: "The payment for this order was refunded to your original payment method.", state: "danger" }
          : { icon: XCircle, title: "Order cancelled", date: timeline.cancelledAt, description: "No payment was completed for this order.", state: "danger" },
      ]
    : [
        { icon: Clock, title: "Order placed", date: timeline.createdAt, description: "Checkout started — awaiting payment confirmation.", state: "done" },
        {
          icon: CreditCard,
          title: "Payment confirmed",
          date: timeline.paidAt,
          description: timeline.paidAt ? "Stripe confirmed your payment and the seller was notified." : "We're waiting for Stripe to confirm payment. This page never marks an order paid on its own.",
          state: timeline.paidAt ? "done" : order.status === "pending" ? "current" : "upcoming",
        },
        {
          icon: Truck,
          title: "Shipped",
          date: timeline.shippedAt,
          description: timeline.shippedAt ? "The seller handed your item to delivery." : "The seller will mark the order as shipped once it's on its way.",
          state: timeline.shippedAt ? "done" : order.status === "confirmed" ? "current" : "upcoming",
        },
        {
          icon: CheckCircle2,
          title: "Delivered",
          date: timeline.deliveredAt,
          description: timeline.deliveredAt ? "Delivery confirmed. You can leave a review." : "Confirm delivery once you have your item in hand.",
          state: timeline.deliveredAt ? "done" : order.status === "shipped" ? "current" : "upcoming",
        },
      ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link href="/dashboard/user/orders">
            <ArrowLeft aria-hidden="true" /> Back to my orders
          </Link>
        </Button>
        <p className="text-xs text-muted-foreground">Order ID: <span className="font-mono">{order.id}</span></p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Order details</p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{order.orderNumber}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Placed on {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} label={statusLabel(order.status, ORDER_STATUS_LABELS)} />
          <StatusBadge status={order.paymentStatus} label={statusLabel(order.paymentStatus, PAYMENT_STATUS_LABELS)} />
          {order.review ? <StatusBadge status="approved" label="Reviewed" /> : null}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr] lg:items-start">
        <div className="min-w-0 space-y-6">
          {/* Item */}
          <Card>
            <CardHeader>
              <CardTitle>Item</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-4 sm:flex-row">
                <img
                  src={resolveImage(order.listing?.image)}
                  alt={order.listing?.title || "Ordered item"}
                  onError={onImageError()}
                  className="aspect-[4/3] w-full shrink-0 rounded-[var(--radius)] border border-border object-cover sm:size-32 sm:aspect-auto"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-xl font-semibold leading-snug">{order.listing?.title}</h2>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {order.listing?.condition ? <span>Condition: <span className="font-medium text-foreground">{conditionLabel(order.listing.condition)}</span></span> : null}
                    {order.listing?.categoryName ? <span>Category: <span className="font-medium text-foreground">{order.listing.categoryName}</span></span> : null}
                    {order.listing?.location ? <span>Location: <span className="font-medium text-foreground">{order.listing.location}</span></span> : null}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <span className="text-sm text-muted-foreground">Item price</span>
                    <span className="font-display text-2xl font-semibold">{formatPrice(order.listing?.price ?? order.amount)}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/listings/${order.listingId}`}>View listing page</Link>
                    </Button>
                    {order.seller ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                        <Store className="size-3.5" aria-hidden="true" /> Sold by {order.seller.name}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Timeline */}
          <Card>
            <CardHeader>
              <CardTitle>Order progress</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="relative">
                {timelineSteps.map((step) => (
                  <TimelineStep key={step.title} {...step} />
                ))}
              </ol>
              {canReview ? (
                <div className="mt-2 flex flex-col gap-3 rounded-[var(--radius)] border border-accent/35 bg-accent-soft/50 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-display text-lg font-semibold">How was your purchase?</p>
                    <p className="text-sm text-muted-foreground">Leave one honest review for the seller — it helps the whole community.</p>
                  </div>
                  <Button onClick={openReview} className="shrink-0">
                    <Star aria-hidden="true" /> Leave a review
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Review */}
          {order.review ? (
            <Card>
              <CardHeader>
                <CardTitle>Your review</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-0.5" aria-label={`${order.review.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((value) => (
                      <Star key={value} className={cn("size-4", value <= order.review.rating ? "fill-[#c9a24b] text-[#c9a24b]" : "text-muted-foreground/40")} aria-hidden="true" />
                    ))}
                  </span>
                  <span className="text-xs text-muted-foreground">Submitted {formatDateTime(order.review.createdAt)}</span>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-foreground/85 text-pretty">{order.review.comment}</p>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="min-w-0 space-y-6">
          {/* Actions */}
          {canConfirm || canPay || canCancel ? (
            <Card className="border-accent/40">
              <CardHeader>
                <CardTitle>Next steps</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {canConfirm ? (
                  <>
                    <p className="text-sm text-muted-foreground text-pretty">
                      Once your item has arrived and matches the listing, confirm delivery. This completes the order and unlocks your review.
                    </p>
                    <Button size="lg" className="w-full" onClick={() => setConfirmOpen(true)}>
                      <CheckCircle2 aria-hidden="true" /> Confirm delivery received
                    </Button>
                  </>
                ) : null}
                {canPay ? (
                  <>
                    <p className="text-sm text-muted-foreground text-pretty">
                      This order is waiting for payment. Continue to secure Stripe Checkout to complete it — the listing stays available until someone pays.
                    </p>
                    <Button asChild size="lg" className="w-full">
                      <Link href={`/checkout/${order.listingId}`}>
                        <CreditCard aria-hidden="true" /> Complete payment · {formatPrice(order.amount)}
                      </Link>
                    </Button>
                  </>
                ) : null}
                {canCancel ? (
                  <Button variant="outline" className="w-full text-muted-foreground hover:text-destructive" onClick={() => setCancelOpen(true)}>
                    <XCircle aria-hidden="true" /> Cancel this order
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {/* Payment summary */}
          <Card>
            <CardHeader>
              <CardTitle>Payment summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Item price</span>
                <span className="font-medium">{formatPrice(order.amount)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Delivery</span>
                <span className="font-medium">Arranged with seller</span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                <span className="font-semibold">Total</span>
                <span className="font-display text-xl font-semibold">{formatPrice(order.amount)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-muted-foreground">Payment status</span>
                <StatusBadge status={order.paymentStatus} label={statusLabel(order.paymentStatus, PAYMENT_STATUS_LABELS)} />
              </div>
              {order.payment?.transactionId ? (
                <div className="flex items-start justify-between gap-3">
                  <span className="shrink-0 text-muted-foreground">Stripe reference</span>
                  <span className="break-all text-right font-mono text-xs text-foreground/80">{order.payment.transactionId}</span>
                </div>
              ) : null}
              {order.paymentStatus === "paid" ? (
                <p className="rounded-[calc(var(--radius)-2px)] bg-secondary/60 p-3 text-xs text-muted-foreground text-pretty">
                  Paid {formatDateTime(timeline.paidAt)} via Stripe. Need a refund?{" "}
                  <Link href="/contact" className="font-semibold text-primary link-underline">Contact support</Link> and an admin will review your order.
                </p>
              ) : null}
              {order.paymentStatus === "refunded" ? (
                <p className="rounded-[calc(var(--radius)-2px)] bg-warning-soft p-3 text-xs text-foreground text-pretty">
                  This payment was refunded {formatDateTime(timeline.refundedAt)}. Refunds can take 5–10 business days to appear on your statement.
                </p>
              ) : null}
            </CardContent>
          </Card>

          {/* Shipping */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="size-4 text-primary" aria-hidden="true" /> Shipping address
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="font-semibold">{address.fullName}</p>
              <p className="text-muted-foreground">{address.address}</p>
              <p className="text-muted-foreground">
                {[address.city, address.postalCode].filter(Boolean).join(" ")}
              </p>
              <p className="text-muted-foreground">{address.phone}</p>
              {address.notes ? <p className="mt-2 rounded-[calc(var(--radius)-2px)] bg-secondary/60 p-3 text-xs text-muted-foreground">Notes: {address.notes}</p> : null}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Dialogs */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm you received this item?"
        description="This marks the order as delivered and lets you leave a review. Only confirm once the item is in your hands."
        confirmLabel="Yes, I received it"
        cancelLabel="Not yet"
        destructive={false}
        onConfirm={handleConfirmDelivery}
        loading={confirming}
      />

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel this order?"
        description={`Order ${order.orderNumber} has not been paid. Cancelling it will expire the checkout link and you won't be charged.`}
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        onConfirm={handleCancel}
        loading={cancelling}
      />

      <Dialog
        open={reviewOpen}
        onOpenChange={(open) => {
          if (!submittingReview) setReviewOpen(open);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Review your purchase</DialogTitle>
            <DialogDescription>
              Share how “{order.listing?.title}” went. Your review is public and appears on the seller&apos;s profile.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReviewSubmit} noValidate className="space-y-5">
            <div className="space-y-2">
              <p className="text-sm font-medium">Your rating</p>
              <RatingPicker
                value={rating}
                onChange={(next) => {
                  setRating(next);
                  if (reviewErrors.rating) setReviewErrors((prev) => ({ ...prev, rating: "" }));
                }}
                error={reviewErrors.rating}
              />
            </div>
            <Field label="Your review" htmlFor="review-comment" error={reviewErrors.comment} hint={`${comment.trim().length}/1000 characters · at least 5`} required>
              <Textarea
                id="review-comment"
                value={comment}
                onChange={(event) => {
                  setComment(event.target.value);
                  if (reviewErrors.comment) setReviewErrors((prev) => ({ ...prev, comment: "" }));
                }}
                rows={5}
                maxLength={1000}
                placeholder="Was the item as described? How was the seller's communication and delivery?"
                aria-invalid={Boolean(reviewErrors.comment)}
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReviewOpen(false)} disabled={submittingReview}>
                Cancel
              </Button>
              <Button type="submit" disabled={submittingReview}>
                {submittingReview ? "Submitting…" : "Submit review"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
