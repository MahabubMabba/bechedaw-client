"use client";

import Link from "next/link";
import { Heart, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/card";
import { useWishlist } from "@/components/wishlist-provider";
import { cn, conditionLabel, formatPrice, onImageError, resolveImage } from "@/lib/utils";

export default function ListingCard({ listing, className, showWishlist = true }) {
  const { isSaved, toggle } = useWishlist();
  const saved = isSaved(listing.id);
  const sold = listing.status === "sold";
  const paused = listing.status === "approved" && !listing.isActive;
  const unavailable = sold || paused || (listing.status !== "approved" && listing.status !== "sold");

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-[var(--radius)] border border-border bg-card shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]",
        className
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <img
          src={resolveImage(listing.images?.[0])}
          alt={listing.title}
          loading="lazy"
          onError={onImageError()}
          className={cn(
            "size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]",
            unavailable && "opacity-70 grayscale-[35%]"
          )}
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant="glass">{conditionLabel(listing.condition)}</Badge>
          {listing.isFeatured && !unavailable ? (
            <Badge className="border-transparent bg-[#e7d6a8] text-[#4d3c12]">Featured</Badge>
          ) : null}
        </div>
        {unavailable ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black/25">
            <span className="rounded-full bg-black/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white">
              {sold ? "Sold" : paused ? "Paused" : "Unavailable"}
            </span>
          </div>
        ) : null}
        {showWishlist && !unavailable ? (
          <button
            type="button"
            onClick={() => toggle(listing.id)}
            aria-label={saved ? `Remove ${listing.title} from wishlist` : `Save ${listing.title} to wishlist`}
            aria-pressed={saved}
            className="absolute right-3 top-3 z-10 inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/92 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Heart className={cn("size-4 transition-colors", saved ? "fill-destructive text-destructive" : "text-[#3a403b]")} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          <span className="truncate">{listing.category?.name || "Uncategorised"}</span>
          {listing.location ? (
            <span className="flex shrink-0 items-center gap-1 normal-case tracking-normal">
              <MapPin className="size-3" aria-hidden="true" />
              <span className="max-w-28 truncate">{listing.location}</span>
            </span>
          ) : null}
        </div>

        <h3 className="mt-2 font-display text-lg font-semibold leading-snug tracking-tight text-foreground">
          <Link href={`/listings/${listing.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {listing.title}
          </Link>
        </h3>

        <div className="mt-3 flex items-end justify-between gap-3 pt-1">
          <p className="font-display text-xl font-semibold text-foreground">{formatPrice(listing.price)}</p>
          <span className="text-xs font-semibold text-primary">View details →</span>
        </div>
      </div>
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[var(--radius)] border border-border bg-card shadow-[var(--shadow-card)]">
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-5 w-4/5" />
        <div className="flex items-center justify-between pt-1">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
    </div>
  );
}
