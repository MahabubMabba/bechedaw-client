"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  HeartHandshake,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Users,
} from "lucide-react";
import ListingCard, { ListingCardSkeleton } from "@/components/listing-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/card";
import { publicFetch } from "@/lib/api";
import { cn, conditionLabel, formatPrice, onImageError, resolveImage, truncate } from "@/lib/utils";

const POPULAR_SEARCHES = ["Camera", "Laptop", "Armchair", "Bicycle", "Books", "Guitar"];

const STEPS = [
  {
    number: "01",
    title: "Create your account",
    text: "Sign up as a buyer in seconds, or apply for a seller account and tell us what you plan to sell.",
  },
  {
    number: "02",
    title: "Find something worth keeping",
    text: "Search verified listings, save favourites to your wishlist, or ask our AI assistant for ideas.",
  },
  {
    number: "03",
    title: "Pay securely with Stripe",
    text: "Checkout is handled by Stripe in test mode. The price always comes from the listing, never the browser.",
  },
  {
    number: "04",
    title: "Receive it and leave a review",
    text: "Track your order from confirmed to shipped, confirm delivery, then rate your seller once.",
  },
];

const BENEFITS = [
  {
    icon: BadgeCheck,
    title: "Reviewed sellers",
    text: "Every seller application is checked by an admin before selling tools unlock.",
  },
  {
    icon: ShieldCheck,
    title: "Admin-checked listings",
    text: "New and edited listings stay hidden until an admin approves them, so what you see is live.",
  },
  {
    icon: CreditCard,
    title: "Protected payments",
    text: "Stripe Checkout, webhook-verified order confirmation and an admin refund path when things go wrong.",
  },
  {
    icon: HeartHandshake,
    title: "A real community",
    text: "One honest review per delivered order keeps ratings trustworthy for everyone.",
  },
];

function Stars({ rating = 5, className }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[#c9a24b]", className)} aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star key={value} className={cn("size-3.5", value <= rating ? "fill-current" : "opacity-30")} aria-hidden="true" />
      ))}
    </span>
  );
}

function HeroCollage({ listings, loading }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <Skeleton className="aspect-[4/5] w-full rounded-[1.25rem]" />
        <div className="space-y-3 pt-8 sm:space-y-4">
          <Skeleton className="aspect-[4/3] w-full rounded-[1.25rem]" />
          <Skeleton className="aspect-square w-full rounded-[1.25rem]" />
        </div>
      </div>
    );
  }

  if (!listings.length) {
    return (
      <div className="surface grain flex aspect-[4/5] flex-col items-center justify-center gap-4 p-8 text-center sm:aspect-[5/5]">
        <span className="grid size-14 place-items-center rounded-2xl bg-accent-soft text-primary">
          <Store className="size-6" aria-hidden="true" />
        </span>
        <div className="space-y-1.5">
          <p className="font-display text-2xl font-semibold">The market board is warming up</p>
          <p className="max-w-xs text-sm text-muted-foreground">Approved listings will appear here as soon as sellers start publishing.</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/listings">Browse listings</Link>
        </Button>
      </div>
    );
  }

  const cards = listings.slice(0, 4);
  return (
    <div className="relative">
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="space-y-3 sm:space-y-4">
          {cards[0] ? <HeroTile listing={cards[0]} className="aspect-[4/5]" /> : null}
          {cards[2] ? <HeroTile listing={cards[2]} className="aspect-[4/3]" /> : null}
        </div>
        <div className="space-y-3 pt-8 sm:space-y-4 sm:pt-10">
          {cards[1] ? <HeroTile listing={cards[1]} className="aspect-[4/3]" /> : null}
          {cards[3] ? <HeroTile listing={cards[3]} className="aspect-[4/5]" /> : null}
        </div>
      </div>

      <div className="absolute -left-3 top-1/2 hidden -translate-y-1/2 items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold shadow-[var(--shadow-lift)] md:flex">
        <span className="grid size-6 place-items-center rounded-full bg-success-soft text-success">
          <BadgeCheck className="size-3.5" aria-hidden="true" />
        </span>
        Admin-approved listings only
      </div>
      <div className="absolute -right-2 bottom-6 hidden items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold shadow-[var(--shadow-lift)] sm:flex">
        <span className="grid size-6 place-items-center rounded-full bg-accent-soft text-primary">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
        </span>
        Secure Stripe checkout
      </div>
    </div>
  );
}

function HeroTile({ listing, className }) {
  return (
    <Link
      href={`/listings/${listing.id}`}
      className={cn(
        "group relative block overflow-hidden rounded-[1.25rem] border border-border bg-muted shadow-[var(--shadow-card)] transition-transform duration-300 hover:-translate-y-1",
        className
      )}
    >
      <img
        src={resolveImage(listing.images?.[0])}
        alt={listing.title}
        onError={onImageError()}
        className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
      <div className="absolute left-3 top-3">
        <Badge variant="glass">{conditionLabel(listing.condition)}</Badge>
      </div>
      <div className="absolute inset-x-3 bottom-3 text-white">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/75">{listing.category?.name || "Marketplace"}</p>
        <p className="mt-0.5 font-display text-sm font-semibold leading-snug sm:text-base">{truncate(listing.title, 38)}</p>
        <p className="mt-1 text-sm font-bold">{formatPrice(listing.price)}</p>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState("");
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [totalListings, setTotalListings] = useState(null);

  const loadListings = useCallback(async () => {
    setListingsLoading(true);
    setListingsError("");
    try {
      const [featuredResult, popularResult, latestResult, countResult] = await Promise.allSettled([
        publicFetch("/api/listings?featured=true&limit=8"),
        publicFetch("/api/listings?limit=8&sort=popular"),
        publicFetch("/api/listings?limit=4&sort=newest"),
        publicFetch("/api/listings?limit=1"),
      ]);
      if (featuredResult.status !== "fulfilled" && popularResult.status !== "fulfilled") {
        throw featuredResult.reason || popularResult.reason;
      }
      const merged = new Map();
      if (featuredResult.status === "fulfilled") {
        for (const item of featuredResult.value.items || []) merged.set(item.id, item);
      }
      if (popularResult.status === "fulfilled") {
        for (const item of popularResult.value.items || []) {
          if (!merged.has(item.id)) merged.set(item.id, item);
        }
      }
      setFeatured([...merged.values()].slice(0, 8));
      if (latestResult.status === "fulfilled") {
        setLatest(latestResult.value.items || []);
      }
      if (countResult.status === "fulfilled") setTotalListings(countResult.value.pagination?.total ?? null);
    } catch (error) {
      setListingsError(error?.message || "Could not load listings right now.");
    } finally {
      setListingsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadListings();
    publicFetch("/api/categories")
      .then((data) => setCategories(data.categories || []))
      .catch(() => setCategories([]))
      .finally(() => setCategoriesLoading(false));
    publicFetch("/api/reviews/featured")
      .then((data) => setReviews(data.reviews || []))
      .catch(() => setReviews([]));
  }, [loadListings]);

  const heroListings = useMemo(() => {
    const featuredOnes = featured.filter((item) => item.isFeatured);
    const rest = featured.filter((item) => !item.isFeatured);
    return [...featuredOnes, ...rest].slice(0, 4);
  }, [featured]);

  function submitSearch(event) {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/listings");
  }

  return (
    <>
      {/* ---------------------------------- Hero ---------------------------------- */}
      <section className="relative overflow-hidden border-b border-border/70">
        <div aria-hidden="true" className="grain pointer-events-none absolute inset-0 opacity-60" />
        <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-10 size-[26rem] rounded-full bg-accent/12 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 size-[22rem] rounded-full bg-[#c19a78]/10 blur-3xl" />

        <div className="shell relative grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-20">
          <div className="min-w-0">
            <p className="eyebrow inline-flex items-center gap-2">
              <span className="h-px w-6 bg-accent" aria-hidden="true" />
              The community marketplace
            </p>
            <h1 className="mt-4 font-display text-[2.6rem] font-semibold leading-[1.02] tracking-tight text-foreground sm:text-6xl lg:text-[3.9rem] xl:text-[4.35rem]">
              Good things deserve a <em className="font-light italic text-primary">second owner.</em>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg">
              Bechedaw is a calmer way to buy and sell pre-owned goods. Browse listings checked by real people, pay through Stripe,
              and give quality things a longer story.
            </p>

            <form onSubmit={submitSearch} role="search" className="mt-8 flex max-w-xl flex-col gap-2 rounded-[1.25rem] border border-border bg-card p-2 shadow-[var(--shadow-card)] sm:flex-row sm:rounded-full">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <label htmlFor="hero-search" className="sr-only">
                  Search listings
                </label>
                <input
                  id="hero-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search cameras, laptops, furniture…"
                  className="h-11 w-full rounded-full bg-transparent pl-11 pr-4 text-sm text-foreground outline-none placeholder:text-muted-foreground"
                />
              </div>
              <Button type="submit" size="lg" className="h-11 shrink-0 px-6">
                Search
                <ArrowRight aria-hidden="true" />
              </Button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-medium">Popular:</span>
              {POPULAR_SEARCHES.map((term) => (
                <Link
                  key={term}
                  href={`/search?q=${encodeURIComponent(term)}`}
                  className="rounded-full border border-border bg-card px-3 py-1 font-medium text-foreground/80 transition-colors hover:border-accent/60 hover:text-foreground"
                >
                  {term}
                </Link>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href="/become-seller">
                  Start selling
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/listings">Explore listings</Link>
              </Button>
            </div>

            <dl className="mt-10 flex flex-wrap gap-x-8 gap-y-4 border-t border-border/80 pt-6">
              <div>
                <dt className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">Live listings</dt>
                <dd className="mt-1 font-display text-2xl font-semibold text-foreground">
                  {totalListings === null ? "—" : totalListings.toLocaleString("en-US")}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">Categories</dt>
                <dd className="mt-1 font-display text-2xl font-semibold text-foreground">
                  {categoriesLoading ? "—" : categories.length.toLocaleString("en-US")}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">Buyer protection</dt>
                <dd className="mt-1 font-display text-2xl font-semibold text-foreground">Stripe</dd>
              </div>
            </dl>
          </div>

          <HeroCollage listings={heroListings} loading={listingsLoading} />
        </div>
      </section>

      {/* -------------------------------- Categories ------------------------------- */}
      {categoriesLoading || categories.length > 0 ? (
        <section className="shell py-14 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Browse by category</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Find your corner of the market</h2>
            </div>
            <Link href="/categories" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary link-underline">
              All categories <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {categoriesLoading
              ? Array.from({ length: 8 }).map((_, index) => (
                  <div key={index} className="surface flex items-center gap-3 p-3">
                    <Skeleton className="size-14 shrink-0 rounded-[calc(var(--radius)-5px)]" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))
              : categories.slice(0, 8).map((category) => (
                  <Link
                    key={category.id || category._id}
                    href={`/categories/${category.id}`}
                    className="group surface flex items-center gap-3 p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-[var(--shadow-card)]"
                  >
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-[calc(var(--radius)-5px)] bg-accent-soft">
                      {category.image ? (
                        <img src={resolveImage(category.image)} alt="" loading="lazy" onError={onImageError()} className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      ) : (
                        <span className="grid size-full place-items-center font-display text-xl font-semibold text-primary">{category.name.charAt(0)}</span>
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-display text-base font-semibold text-foreground">{category.name}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {category.listingCount} listing{category.listingCount === 1 ? "" : "s"}
                      </span>
                    </span>
                  </Link>
                ))}
          </div>
        </section>
      ) : null}

      {/* ------------------------------ Featured listings ------------------------- */}
      <section className="shell pb-14 sm:pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Fresh on Bechedaw</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Featured finds</h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">Hand-picked listings from approved sellers, updated as new items go live.</p>
          </div>
          <Button asChild variant="outline">
            <Link href="/listings">
              View all listings <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {listingsError ? (
          <div role="alert" className="surface mt-8 flex flex-col items-center gap-3 px-6 py-12 text-center">
            <p className="font-display text-xl font-semibold">We couldn&apos;t load listings</p>
            <p className="max-w-md text-sm text-muted-foreground">{listingsError}</p>
            <Button variant="outline" onClick={loadListings}>Try again</Button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {listingsLoading
              ? Array.from({ length: 8 }).map((_, index) => <ListingCardSkeleton key={index} />)
              : featured.length > 0
                ? featured.map((listing) => <ListingCard key={listing.id} listing={listing} />)
                : (
                  <div className="surface col-span-full flex flex-col items-center gap-3 px-6 py-14 text-center">
                    <span className="grid size-12 place-items-center rounded-full bg-accent-soft text-primary">
                      <Store className="size-5" aria-hidden="true" />
                    </span>
                    <p className="font-display text-xl font-semibold">No live listings yet</p>
                    <p className="max-w-md text-sm text-muted-foreground">Approved listings will show up here. If you have something to sell, apply for a seller account.</p>
                    <Button asChild className="mt-1"><Link href="/become-seller">Become a seller</Link></Button>
                  </div>
                )}
          </div>
        )}
      </section>

      {/* ------------------------------- Latest listings -------------------------- */}
      {latest.length > 0 ? (
        <section className="shell pb-14 sm:pb-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Just added</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Latest listings</h2>
            </div>
            <Link href="/listings?sort=newest" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary link-underline">
              See newest first <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {latest.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      ) : null}

      {/* -------------------------------- How it works ----------------------------- */}
      <section className="border-y border-border/70 bg-card/60">
        <div className="shell py-14 sm:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">How Bechedaw works</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">From browsing to doorstep, in four clear steps</h2>
          </div>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {STEPS.map((step) => (
              <li key={step.number} className="relative">
                <span className="font-display text-4xl font-light italic text-accent">{step.number}</span>
                <div className="mt-4 h-px w-full bg-border" aria-hidden="true" />
                <h3 className="mt-4 font-display text-xl font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* --------------------------------- Benefits -------------------------------- */}
      <section className="shell py-14 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
          <div>
            <p className="eyebrow">Why Bechedaw</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">A marketplace that takes its time</h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground text-pretty">
              No endless feed of strangers. Bechedaw keeps the catalogue small enough to trust: sellers are approved, listings are
              reviewed, and every order has a clear paper trail.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => window.dispatchEvent(new Event("open-assistant"))}>
                <Sparkles aria-hidden="true" />
                Ask Bechedaw AI
              </Button>
              <Button asChild variant="ghost">
                <Link href="/about">Our story <ArrowRight aria-hidden="true" /></Link>
              </Button>
            </div>
            <div className="mt-8 flex items-center gap-3 rounded-[var(--radius)] border border-border bg-card p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-primary">
                <Users className="size-[18px]" aria-hidden="true" />
              </span>
              <p className="text-sm text-muted-foreground text-pretty">
                Shopping for something specific? The assistant only recommends listings that are approved and available right now.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {BENEFITS.map((benefit) => (
              <div key={benefit.title} className="surface flex flex-col gap-3 p-6">
                <span className="grid size-11 place-items-center rounded-[calc(var(--radius)-2px)] bg-accent-soft text-primary">
                  <benefit.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="font-display text-xl font-semibold">{benefit.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{benefit.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------ Community reviews -------------------------- */}
      {reviews.length > 0 ? (
        <section className="shell pb-14 sm:pb-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">From the community</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">What buyers are saying</h2>
            </div>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {reviews.slice(0, 3).map((review) => (
              <figure key={review._id || review.id} className="surface flex flex-col gap-4 p-6">
                <Stars rating={review.rating} />
                <blockquote className="flex-1 text-sm leading-relaxed text-foreground/90 text-pretty">“{truncate(review.comment, 240)}”</blockquote>
                <figcaption className="flex items-center gap-3 border-t border-border pt-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-primary">
                    {(review.reviewerName || "B").slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{review.reviewerName || "Bechedaw buyer"}</span>
                    {review.listingTitle ? <span className="block truncate text-xs text-muted-foreground">Bought “{truncate(review.listingTitle, 40)}”</span> : null}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {/* --------------------------------- Seller CTA ------------------------------ */}
      <section className="shell pb-16 sm:pb-24">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-[var(--brand-ink)] px-6 py-12 text-[var(--brand-ink-foreground)] sm:px-10 sm:py-16 lg:px-16">
          <div aria-hidden="true" className="grain pointer-events-none absolute inset-0 opacity-30" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-accent/25 blur-3xl" />
          <div className="relative grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-ink-muted)]">Sell with Bechedaw</p>
              <h2 className="mt-3 max-w-2xl font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">
                Turn things you&apos;ve outgrown into someone else&apos;s next favourite.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--brand-ink-muted)] text-pretty">
                Apply for a seller account, get approved by an admin, then publish listings with photos and a fair price. You keep
                control of availability, orders and delivery updates.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" className="bg-[#f1f2ec] text-[#252925] hover:bg-white">
                  <Link href="/become-seller">
                    Become a seller <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white">
                  <Link href="/register?type=seller">Create seller account</Link>
                </Button>
              </div>
            </div>
            <ul className="space-y-4 rounded-[1.25rem] border border-white/12 bg-white/[0.06] p-6 backdrop-blur-sm">
              {[
                "Admin-reviewed seller applications",
                "Draft, submit and track listing approval",
                "Sales, revenue and order analytics",
                "Payout visibility for every paid order",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-white/90">
                  <BadgeCheck className="mt-0.5 size-5 shrink-0 text-[#b9c7b0]" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
