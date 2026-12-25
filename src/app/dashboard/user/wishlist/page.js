"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import ListingCard from "@/components/listing-card";
import { useWishlist } from "@/components/wishlist-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { conditionLabel, formatPrice, onImageError, resolveImage } from "@/lib/utils";

function isAvailable(listing) {
  return listing.status === "approved" && listing.isActive;
}

export default function BuyerWishlistPage() {
  const { toggle } = useWishlist();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch("/api/wishlist");
      setItems(result.items || []);
    } catch (requestError) {
      setError(requestError?.message || "Could not load your wishlist.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function removeItem(listing) {
    setRemovingId(listing.id);
    const ok = await toggle(listing.id);
    if (ok) setItems((prev) => prev.filter((item) => item.id !== listing.id));
    setRemovingId("");
  }

  const available = items.filter(isAvailable);
  const unavailable = items.filter((item) => !isAvailable(item));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Buying"
        title="My wishlist"
        description="Items you've saved for later. We keep them here even if they sell, so you know what to look out for."
        actions={
          <Button asChild variant="outline">
            <Link href="/listings">
              <ShoppingBag aria-hidden="true" /> Find more listings
            </Link>
          </Button>
        }
      />

      {error ? (
        <ErrorState title="Could not load your wishlist" message={error} onRetry={load} />
      ) : loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="surface overflow-hidden">
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="space-y-3 p-4">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-4 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Tap the heart on any listing to save it here. Saved items stay on your list until you remove them."
          action={
            <Button asChild>
              <Link href="/listings">Browse listings</Link>
            </Button>
          }
        />
      ) : (
        <>
          {available.length > 0 ? (
            <section aria-label="Available saved items">
              <h2 className="mb-4 font-display text-xl font-semibold">
                Available now <span className="text-base font-normal text-muted-foreground">({available.length})</span>
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {available.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            </section>
          ) : null}

          {unavailable.length > 0 ? (
            <section aria-label="Unavailable saved items">
              <h2 className="mb-4 font-display text-xl font-semibold">
                No longer available <span className="text-base font-normal text-muted-foreground">({unavailable.length})</span>
              </h2>
              <ul className="grid gap-4 sm:grid-cols-2">
                {unavailable.map((listing) => (
                  <li key={listing.id} className="surface flex items-center gap-4 p-3">
                    <Link href={`/listings/${listing.id}`} className="relative size-20 shrink-0 overflow-hidden rounded-[calc(var(--radius)-2px)] border border-border bg-muted">
                      <img src={resolveImage(listing.images?.[0])} alt="" onError={onImageError()} className="size-full object-cover opacity-70 grayscale" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary">{listing.status === "sold" ? "Sold" : listing.status === "pending" ? "Under review" : listing.status === "rejected" ? "Unavailable" : "Paused by seller"}</Badge>
                        <Badge variant="outline">{conditionLabel(listing.condition)}</Badge>
                      </div>
                      <Link href={`/listings/${listing.id}`} className="mt-1 block truncate font-display text-base font-semibold hover:text-primary">
                        {listing.title}
                      </Link>
                      <p className="text-sm font-semibold text-muted-foreground">{formatPrice(listing.price)}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => removeItem(listing)}
                      disabled={removingId === listing.id}
                      aria-label={`Remove ${listing.title} from wishlist`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
