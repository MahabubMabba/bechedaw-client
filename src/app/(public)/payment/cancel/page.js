"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ShoppingBag, XCircle } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";

function PaymentCancelContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "";
  const { isAuthenticated, isPending } = useAuth();
  const [cancelling, setCancelling] = useState(false);

  // Best-effort: expire the open Stripe session and mark the unpaid order cancelled.
  useEffect(() => {
    if (!orderId || isPending || !isAuthenticated || cancelling) return;
    let cancelled = false;
    apiFetch(`/api/orders/${orderId}/cancel`, { method: "POST" })
      .catch(() => {
        // The order may already be cancelled/expired — nothing to do.
      })
      .finally(() => {
        if (!cancelled) setCancelling(true);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, isPending, isAuthenticated]);

  return (
    <Card className="mx-auto w-full max-w-xl">
      <div className="flex flex-col items-center gap-4 p-8 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-warning-soft text-warning">
          <XCircle className="size-8" aria-hidden="true" />
        </span>
        <p className="eyebrow">Checkout cancelled</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">No charge was made</h1>
        <p className="max-w-md text-sm text-muted-foreground text-pretty">
          You left Stripe Checkout before completing payment, so nothing was charged and the order was not confirmed. The listing is
          still available unless someone else buys it first.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link href="/listings">
              <ShoppingBag aria-hidden="true" /> Back to listings
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={orderId ? "/dashboard/user/orders" : "/"}>
              <ArrowLeft aria-hidden="true" /> {orderId ? "View my orders" : "Back to home"}
            </Link>
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Want to try again? Open the listing and choose <span className="font-semibold text-foreground">Buy now</span> — we&apos;ll start a fresh secure checkout.
        </p>
      </div>
    </Card>
  );
}

export default function PaymentCancelPage() {
  return (
    <div className="shell py-12 sm:py-16">
      <Suspense
        fallback={
          <Card className="mx-auto w-full max-w-xl">
            <div className="space-y-4 p-8">
              <Skeleton className="mx-auto size-14 rounded-full" />
              <Skeleton className="mx-auto h-7 w-56" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </div>
          </Card>
        }
      >
        <PaymentCancelContent />
      </Suspense>
    </div>
  );
}
