"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquarePlus, Star } from "lucide-react";
import PageHeader from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { cn, formatDate, onImageError, resolveImage } from "@/lib/utils";

export default function BuyerReviewsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch("/api/reviews/me");
      setItems(result.items || []);
    } catch (requestError) {
      setError(requestError?.message || "Could not load your reviews.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const average = items.length ? items.reduce((sum, item) => sum + item.rating, 0) / items.length : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Buying"
        title="My reviews"
        description="Reviews you've left for sellers after confirmed deliveries. Each delivered order can be reviewed once."
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/user/orders">
              <MessageSquarePlus aria-hidden="true" /> Review a delivered order
            </Link>
          </Button>
        }
      />

      {!loading && !error && items.length > 0 ? (
        <div className="surface flex flex-wrap items-center gap-x-8 gap-y-3 p-4 sm:p-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Reviews written</p>
            <p className="mt-1 font-display text-2xl font-semibold">{items.length}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Average rating you gave</p>
            <p className="mt-1 flex items-center gap-2 font-display text-2xl font-semibold">
              {average.toFixed(1)}
              <Star className="size-5 fill-[#c9a24b] text-[#c9a24b]" aria-hidden="true" />
            </p>
          </div>
          <p className="max-w-md text-xs text-muted-foreground text-pretty">
            To write a new review, open a <span className="font-semibold text-foreground">delivered</span> order and choose “Leave a review”.
          </p>
        </div>
      ) : null}

      {error ? (
        <ErrorState title="Could not load your reviews" message={error} onRetry={load} />
      ) : loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="surface space-y-3 p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Star}
          title="You haven't written any reviews yet"
          description="Once an order is marked as delivered, open it from My Orders and leave a review to help other buyers."
          action={
            <Button asChild>
              <Link href="/dashboard/user/orders">Go to my orders</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2">
          {items.map((review) => (
            <li key={review.id} className="surface flex flex-col gap-4 p-5">
              <div className="flex items-start gap-4">
                <img
                  src={resolveImage(review.listingImage)}
                  alt=""
                  onError={onImageError()}
                  className="size-16 shrink-0 rounded-[calc(var(--radius)-2px)] border border-border object-cover"
                />
                <div className="min-w-0 flex-1">
                  <Link href={`/listings/${review.listingId}`} className="line-clamp-2 font-display text-lg font-semibold leading-snug hover:text-primary">
                    {review.listingTitle || "Listing"}
                  </Link>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((value) => (
                        <Star
                          key={value}
                          className={cn("size-3.5", value <= review.rating ? "fill-[#c9a24b] text-[#c9a24b]" : "text-muted-foreground/40")}
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                    <span className="text-xs text-muted-foreground">· {formatDate(review.createdAt)}</span>
                  </div>
                </div>
              </div>
              <p className="flex-1 whitespace-pre-line text-sm leading-relaxed text-foreground/85 text-pretty">{review.comment}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
