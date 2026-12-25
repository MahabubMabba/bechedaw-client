"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Eye,
  Heart,
  MapPin,
  Pencil,
  RefreshCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
} from "lucide-react";
import ListingCard, { ListingCardSkeleton } from "@/components/listing-card";
import LoginRequiredDialog from "@/components/login-required-dialog";
import { useAuth } from "@/components/auth-provider";
import { useWishlist } from "@/components/wishlist-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { publicFetch } from "@/lib/api";
import { cn, conditionLabel, formatDate, formatPrice, onImageError, resolveImage, truncate } from "@/lib/utils";

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;
  const { user, isAuthenticated } = useAuth();
  const { isSaved, toggle } = useWishlist();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [similar, setSimilar] = useState([]);
  const [similarLoading, setSimilarLoading] = useState(false);
  const [loginDialog, setLoginDialog] = useState({
    open: false,
    title: "Sign in required",
    description: "",
    redirectTo: "/",
  });

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const result = await publicFetch(`/api/listings/${id}`);
      setData(result);
      setActiveImage(0);
    } catch (requestError) {
      setError({ status: requestError?.status || 0, message: requestError?.message || "Could not load this listing." });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const categoryId = data?.listing?.categoryId;
  useEffect(() => {
    if (!categoryId) return undefined;
    let cancelled = false;
    setSimilarLoading(true);
    publicFetch(`/api/listings?category=${categoryId}&limit=5&sort=newest`)
      .then((result) => {
        if (!cancelled) setSimilar((result.items || []).filter((item) => item.id !== id).slice(0, 4));
      })
      .catch(() => {
        if (!cancelled) setSimilar([]);
      })
      .finally(() => {
        if (!cancelled) setSimilarLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [categoryId, id]);

  if (loading) {
    return (
      <div className="shell py-10 sm:py-14">
        <Skeleton className="h-4 w-64" />
        <div className="mt-6 grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-4">
            <Skeleton className="aspect-[4/3] w-full rounded-[1.25rem]" />
            <div className="flex gap-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="size-20 rounded-[calc(var(--radius)-2px)]" />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-10 w-4/5" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-12 w-full rounded-full" />
            <Skeleton className="h-36 w-full rounded-[var(--radius)]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data?.listing) {
    return (
      <div className="shell py-16">
        <div className="surface mx-auto flex max-w-lg flex-col items-center gap-4 px-6 py-12 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-accent-soft text-primary">
            <ShoppingBag className="size-5" aria-hidden="true" />
          </span>
          <h1 className="font-display text-2xl font-semibold">
            {error?.status === 404 ? "This listing isn't available" : "Could not load listing"}
          </h1>
          <p className="text-sm text-muted-foreground text-pretty">
            {error?.status === 404
              ? "It may have been sold, paused by the seller, or is still waiting for admin approval."
              : error?.message || "Please try again in a moment."}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={load}>Try again</Button>
            <Button asChild>
              <Link href="/listings">Browse other listings</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { listing, sellerStats } = data;
  const images = listing.images?.length ? listing.images : ["/placeholder.svg"];
  const seller = listing.seller;
  const saved = isSaved(listing.id);
  const isOwner = isAuthenticated && user?.id === listing.sellerId;
  const isAdmin = isAuthenticated && user?.role === "admin";
  const available = listing.status === "approved" && listing.isActive;

  function handleBuy() {
    if (!isAuthenticated) {
      setLoginDialog({
        open: true,
        title: "Sign in to buy this item",
        description: "Please sign in or create an account to continue to secure checkout. We will bring you right back to this purchase.",
        redirectTo: `/checkout/${listing.id}`,
      });
      return;
    }
    router.push(`/checkout/${listing.id}`);
  }

  function handleWriteReview() {
    if (!isAuthenticated) {
      setLoginDialog({
        open: true,
        title: "Sign in to write a review",
        description: "Reviews come from verified buyers after delivery. Sign in to view your delivered orders and rate your seller.",
        redirectTo: `/listings/${listing.id}`,
      });
      return;
    }
    router.push("/dashboard/user/orders?status=delivered");
  }

  return (
    <div className="pb-16">
      <div className="shell pt-8 sm:pt-10">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/listings" className="hover:text-foreground">Listings</Link>
          {listing.category ? (
            <>
              <span aria-hidden="true">/</span>
              <Link href={`/categories/${listing.category.id}`} className="hover:text-foreground">{listing.category.name}</Link>
            </>
          ) : null}
          <span aria-hidden="true">/</span>
          <span className="max-w-[12rem] truncate text-foreground sm:max-w-xs">{listing.title}</span>
        </nav>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          {/* Gallery */}
          <div className="min-w-0 space-y-4">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] border border-border bg-muted shadow-[var(--shadow-card)]">
              <img src={resolveImage(images[activeImage] || images[0])} alt={listing.title} onError={onImageError()} className="size-full object-cover" />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <Badge variant="glass">{conditionLabel(listing.condition)}</Badge>
                {listing.isFeatured ? <Badge className="border-transparent bg-[#e7d6a8] text-[#4d3c12]">Featured</Badge> : null}
              </div>
              {!available ? (
                <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                  <span className="rounded-full bg-black/75 px-5 py-2 text-sm font-semibold uppercase tracking-wider text-white">
                    {listing.status === "sold" ? "Sold" : "Currently unavailable"}
                  </span>
                </div>
              ) : null}
            </div>
            {images.length > 1 ? (
              <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar" role="tablist" aria-label="Listing images">
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    role="tab"
                    aria-selected={index === activeImage}
                    aria-label={`Show image ${index + 1} of ${images.length}`}
                    onClick={() => setActiveImage(index)}
                    className={cn(
                      "size-20 shrink-0 cursor-pointer overflow-hidden rounded-[calc(var(--radius)-2px)] border-2 transition-all",
                      index === activeImage ? "border-accent ring-2 ring-accent/25" : "border-transparent opacity-75 hover:opacity-100"
                    )}
                  >
                    <img src={resolveImage(image)} alt="" onError={onImageError()} className="size-full object-cover" />
                  </button>
                ))}
              </div>
            ) : null}

            <Card className="hidden lg:block">
              <div className="grid grid-cols-3 divide-x divide-border">
                {[
                  { icon: ShieldCheck, title: "Secure checkout", text: "Pay via Stripe" },
                  { icon: BadgeCheck, title: "Admin-approved", text: "Reviewed listing" },
                  { icon: RefreshCcw, title: "Refund cover", text: "Admin-managed refunds" },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-2.5 p-4">
                    <item.icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Details */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {listing.category ? (
                <Link href={`/categories/${listing.category.id}`}>
                  <Badge variant="accent">{listing.category.name}</Badge>
                </Link>
              ) : null}
              <Badge variant="outline">{conditionLabel(listing.condition)}</Badge>
              {available ? <Badge variant="success">Available now</Badge> : null}
            </div>

            <h1 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{listing.title}</h1>

            <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">Price</p>
                <p className="mt-1 font-display text-4xl font-semibold tracking-tight text-foreground">{formatPrice(listing.price)}</p>
                <p className="mt-1 text-xs text-muted-foreground">Listed in USD · secure Stripe Checkout</p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {listing.location ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5" aria-hidden="true" /> {listing.location}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5" aria-hidden="true" /> {formatDate(listing.createdAt)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="size-3.5" aria-hidden="true" /> {listing.views} view{listing.views === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              {isOwner ? (
                <>
                  <Button asChild size="lg" className="flex-1">
                    <Link href={`/dashboard/seller/listings/${listing.id}/edit`}>
                      <Pencil aria-hidden="true" /> Edit listing
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link href="/dashboard/seller/listings">My listings</Link>
                  </Button>
                </>
              ) : isAdmin ? (
                <>
                  <Button asChild size="lg" className="flex-1">
                    <Link href="/dashboard/admin/listings">Moderate in admin</Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link href="/dashboard/admin/listings">Admin dashboard</Link>
                  </Button>
                </>
              ) : (
                <>
                  <Button size="lg" className="flex-1" disabled={!available} onClick={handleBuy}>
                    <ShoppingBag aria-hidden="true" />
                    {available ? "Buy now" : listing.status === "sold" ? "Sold" : "Unavailable"}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => toggle(listing.id)}
                    aria-pressed={saved}
                    className="sm:min-w-40"
                  >
                    <Heart className={cn(saved && "fill-destructive text-destructive")} aria-hidden="true" />
                    {saved ? "Saved" : "Save to wishlist"}
                  </Button>
                </>
              )}
            </div>
            {!available && !isOwner && !isAdmin ? (
              <p className="mt-3 text-xs text-muted-foreground">
                This item is no longer available for purchase.{" "}
                <Link href={listing.category ? `/categories/${listing.category.id}` : "/listings"} className="font-semibold text-primary link-underline">
                  See similar listings
                </Link>
              </p>
            ) : null}

            <section className="mt-8">
              <h2 className="font-display text-xl font-semibold">Description</h2>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-foreground/85 text-pretty">{listing.description}</p>
            </section>

            {/* Seller card */}
            {seller ? (
              <section className="mt-8 rounded-[var(--radius)] border border-border bg-card p-5 shadow-[var(--shadow-card)]">
                <div className="flex items-start gap-4">
                  <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-accent-soft font-display text-lg font-semibold text-primary">
                    {seller.profileImage ? (
                      <img src={resolveImage(seller.profileImage)} alt="" onError={onImageError()} className="size-full object-cover" />
                    ) : (
                      (seller.name || "S").charAt(0).toUpperCase()
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-semibold leading-tight">{seller.name}</h2>
                      <Badge variant="success" className="gap-1">
                        <BadgeCheck className="size-3" aria-hidden="true" /> Verified seller
                      </Badge>
                    </div>
                    {seller.ownerName && seller.businessName && seller.ownerName !== seller.businessName ? (
                      <p className="mt-0.5 text-xs text-muted-foreground">Run by {seller.ownerName}</p>
                    ) : null}
                    {seller.businessDescription ? (
                      <p className="mt-2 line-clamp-3 text-sm text-muted-foreground text-pretty">{seller.businessDescription}</p>
                    ) : null}
                  </div>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-4">
                  <div>
                    <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Rating</dt>
                    <dd className="mt-1 flex items-center gap-1.5 font-display text-lg font-semibold">
                      <Star className="size-4 fill-[#c9a24b] text-[#c9a24b]" aria-hidden="true" />
                      {sellerStats.averageRating > 0 ? sellerStats.averageRating.toFixed(1) : "New"}
                    </dd>
                    <dd className="text-[11px] text-muted-foreground">{sellerStats.reviewCount} review{sellerStats.reviewCount === 1 ? "" : "s"}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Completed sales</dt>
                    <dd className="mt-1 font-display text-lg font-semibold">{sellerStats.completedSales}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Live listings</dt>
                    <dd className="mt-1 font-display text-lg font-semibold">{sellerStats.activeListings}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Selling since</dt>
                    <dd className="mt-1 font-display text-lg font-semibold">{formatDate(seller.createdAt)}</dd>
                  </div>
                </dl>
                {!isOwner && !isAdmin ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <p className="text-xs text-muted-foreground">
                      Purchased this item? Leave one verified review after confirming delivery.
                    </p>
                    <Button type="button" variant="outline" size="sm" onClick={handleWriteReview}>
                      <Star aria-hidden="true" />
                      Write a review
                    </Button>
                  </div>
                ) : null}
              </section>
            ) : null}
          </div>
        </div>
      </div>

      {/* Similar listings */}
      <section className="shell mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Keep exploring</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              {listing.category ? `More in ${listing.category.name}` : "Similar listings"}
            </h2>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href={listing.category ? `/categories/${listing.category.id}` : "/listings"}>
              <ArrowLeft aria-hidden="true" /> Back to listings
            </Link>
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {similarLoading
            ? Array.from({ length: 4 }).map((_, index) => <ListingCardSkeleton key={index} />)
            : similar.length > 0
              ? similar.map((item) => <ListingCard key={item.id} listing={item} />)
              : (
                <div className="surface col-span-full flex flex-col items-center gap-3 px-6 py-10 text-center">
                  <Store className="size-5 text-primary" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No other live listings in this category right now.</p>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/listings">Browse all listings</Link>
                  </Button>
                </div>
              )}
        </div>
      </section>

      <LoginRequiredDialog
        open={loginDialog.open}
        onOpenChange={(open) => setLoginDialog((prev) => ({ ...prev, open }))}
        title={loginDialog.title}
        description={loginDialog.description}
        redirectTo={loginDialog.redirectTo}
      />
    </div>
  );
}
