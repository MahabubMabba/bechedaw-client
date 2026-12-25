"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, Package, RotateCcw, ShieldCheck, XCircle } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, Skeleton, Spinner } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/utils";

const POLL_INTERVAL = 2500;
const MAX_ATTEMPTS = 16;

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") || "";
  const orderId = searchParams.get("orderId") || "";
  const { isAuthenticated, isPending: authPending, user } = useAuth();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState(0);
  const timerRef = useRef(null);

  const loadOrder = useCallback(async () => {
    if (!orderId && !sessionId) return null;
    try {
      let result;
      if (sessionId) {
        result = await apiFetch("/api/payments/verify-session", {
          method: "POST",
          body: { sessionId, ...(orderId ? { orderId } : {}) },
        });
      } else {
        result = await apiFetch(`/api/orders/${orderId}`);
      }
      setOrder(result.order);
      setError("");
      return result.order;
    } catch (requestError) {
      setError(requestError?.message || "Could not verify this payment.");
      return null;
    } finally {
      setLoading(false);
    }
  }, [orderId, sessionId]);

  useEffect(() => {
    if (authPending || !isAuthenticated || (!orderId && !sessionId)) {
      if (!authPending && !isAuthenticated) setLoading(false);
      return undefined;
    }
    let cancelled = false;
    let attempt = 0;

    async function verifyAndPoll() {
      const current = await loadOrder();
      if (cancelled) return;
      attempt += 1;
      setAttempts(attempt);
      const settled = current && ["paid", "refunded"].includes(current.paymentStatus);
      const finalFailure = current && ["cancelled"].includes(current.status);
      if (!settled && !finalFailure && attempt < 4) {
        timerRef.current = setTimeout(verifyAndPoll, POLL_INTERVAL);
      }
    }

    verifyAndPoll();
    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [authPending, isAuthenticated, orderId, sessionId, loadOrder]);

  if (authPending || (isAuthenticated && loading && orderId)) {
    return (
      <Card className="mx-auto w-full max-w-xl">
        <div className="space-y-4 p-8">
          <Skeleton className="mx-auto size-14 rounded-full" />
          <Skeleton className="mx-auto h-7 w-56" />
          <Skeleton className="mx-auto h-4 w-72 max-w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </Card>
    );
  }

  if (!orderId) {
    return (
      <Card className="mx-auto w-full max-w-xl">
        <div className="flex flex-col items-center gap-4 p-8 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-primary">
            <ShieldCheck className="size-6" aria-hidden="true" />
          </span>
          <h1 className="font-display text-2xl font-semibold">Check your orders</h1>
          <p className="text-sm text-muted-foreground text-pretty">
            We couldn&apos;t find an order reference in this link. Your order status is always shown in your dashboard — it is only marked
            paid after Stripe confirms the payment.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild><Link href="/dashboard/user/orders">View my orders</Link></Button>
            <Button asChild variant="outline"><Link href="/listings">Browse listings</Link></Button>
          </div>
        </div>
      </Card>
    );
  }

  if (!isAuthenticated) {
    return (
      <Card className="mx-auto w-full max-w-xl">
        <div className="flex flex-col items-center gap-4 p-8 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-primary">
            <Package className="size-6" aria-hidden="true" />
          </span>
          <h1 className="font-display text-2xl font-semibold">Sign in to see your order status</h1>
          <p className="text-sm text-muted-foreground text-pretty">
            This page never marks an order as paid. Sign in with the account you used at checkout and we&apos;ll show you the confirmed status.
          </p>
          <Button asChild>
            <Link href={`/login?redirect=${encodeURIComponent(`/payment/success?orderId=${orderId}${sessionId ? `&session_id=${sessionId}` : ""}`)}`}>
              Sign in
            </Link>
          </Button>
        </div>
      </Card>
    );
  }

  if (error && !order) {
    return (
      <Card className="mx-auto w-full max-w-xl">
        <div className="flex flex-col items-center gap-4 p-8 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-destructive/12 text-destructive">
            <XCircle className="size-6" aria-hidden="true" />
          </span>
          <h1 className="font-display text-2xl font-semibold">We couldn&apos;t load this order</h1>
          <p className="text-sm text-muted-foreground">{error}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={loadOrder} variant="outline">Try again</Button>
            <Button asChild><Link href="/dashboard/user/orders">My orders</Link></Button>
          </div>
        </div>
      </Card>
    );
  }

  const paid = order?.paymentStatus === "paid";
  const refunded = order?.paymentStatus === "refunded";
  const failed = order?.status === "cancelled" && order?.paymentStatus !== "paid";
  const waiting = !paid && !refunded && !failed;

  return (
    <Card className="mx-auto w-full max-w-xl overflow-hidden">
      <div className="flex flex-col items-center gap-3 border-b border-border bg-card px-6 pb-6 pt-8 text-center">
        <span
          className={`grid size-16 place-items-center rounded-full ${
            paid ? "bg-success-soft text-success" : refunded ? "bg-warning-soft text-warning" : failed ? "bg-destructive/12 text-destructive" : "bg-accent-soft text-primary"
          }`}
        >
          {paid ? (
            <CheckCircle2 className="size-8" aria-hidden="true" />
          ) : refunded ? (
            <RotateCcw className="size-7" aria-hidden="true" />
          ) : failed ? (
            <XCircle className="size-7" aria-hidden="true" />
          ) : (
            <Spinner className="size-7" label="Confirming payment" />
          )}
        </span>
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          {paid ? "Payment confirmed" : refunded ? "Payment refunded" : failed ? "Payment not completed" : "Confirming your payment…"}
        </h1>
        <p className="max-w-md text-sm text-muted-foreground text-pretty">
          {paid
            ? "Stripe confirmed your payment and the order is now marked as confirmed. The seller has been notified."
            : refunded
              ? "The item became unavailable before your payment was confirmed, so this payment was refunded automatically."
              : failed
                ? "This checkout was cancelled or expired before payment completed. You have not been charged."
                : "We're verifying your payment directly with Stripe on our server. This page never marks an order as paid on its own."}
        </p>
        {waiting ? (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
            <Clock className="size-3.5" aria-hidden="true" />
            Checking again automatically… ({attempts}/{MAX_ATTEMPTS})
          </p>
        ) : null}
      </div>

      {order ? (
        <div className="space-y-4 p-6">
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Order number</dt>
              <dd className="mt-1 font-semibold">{order.orderNumber}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Amount</dt>
              <dd className="mt-1 font-semibold">{formatPrice(order.amount)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Item</dt>
              <dd className="mt-1 font-semibold">{order.listing?.title}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Order status</dt>
              <dd className="mt-1 font-semibold capitalize">{order.status}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Payment status</dt>
              <dd className="mt-1 font-semibold capitalize">{order.paymentStatus}</dd>
            </div>
          </dl>

          {waiting && attempts >= MAX_ATTEMPTS ? (
            <p className="rounded-[calc(var(--radius)-2px)] border border-warning/30 bg-warning-soft px-4 py-3 text-xs text-foreground text-pretty">
              This is taking longer than usual. If you completed payment, Stripe&apos;s webhook may still be on its way — your order page will update as
              soon as it arrives. You can safely close this page.
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild>
              <Link href={`/dashboard/user/orders/${order.id}`}>View order details</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/listings">Continue shopping</Link>
            </Button>
            {waiting ? (
              <Button variant="ghost" onClick={loadOrder}>Refresh status</Button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-2 border-t border-border bg-secondary/50 px-6 py-3 text-xs text-muted-foreground">
        <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
        Orders are only marked paid after our server verifies the Checkout Session directly with Stripe.
      </div>
    </Card>
  );
}

export default function PaymentSuccessPage() {
  return (
    <div className="shell py-12 sm:py-16">
      <Suspense
        fallback={
          <Card className="mx-auto w-full max-w-xl">
            <div className="space-y-4 p-8">
              <Skeleton className="mx-auto size-14 rounded-full" />
              <Skeleton className="mx-auto h-7 w-56" />
              <Skeleton className="h-24 w-full" />
            </div>
          </Card>
        }
      >
        <PaymentSuccessContent />
      </Suspense>
    </div>
  );
}
