"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CreditCard, Lock, ShieldCheck, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/layout/logo";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { apiFetch, publicFetch } from "@/lib/api";
import { conditionLabel, formatPrice, onImageError, resolveImage } from "@/lib/utils";

const INITIAL_SHIPPING = { fullName: "", phone: "", address: "", city: "", postalCode: "", notes: "" };

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const listingId = params?.id;
  const { user, isPending: authPending, isAuthenticated } = useAuth();

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [shipping, setShipping] = useState(INITIAL_SHIPPING);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [prefilled, setPrefilled] = useState(false);

  const loadListing = useCallback(async () => {
    if (!listingId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const result = await publicFetch(`/api/listings/${listingId}`);
      setListing(result.listing);
    } catch (error) {
      setLoadError({ status: error?.status || 0, message: error?.message || "Could not load this listing." });
    } finally {
      setLoading(false);
    }
  }, [listingId]);

  useEffect(() => {
    loadListing();
  }, [loadListing]);

  useEffect(() => {
    if (authPending) return;
    if (!isAuthenticated) {
      router.replace(`/login?redirect=${encodeURIComponent(`/checkout/${listingId}`)}`);
    }
  }, [authPending, isAuthenticated, listingId, router]);

  useEffect(() => {
    if (!prefilled && user) {
      setShipping((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name || "",
        phone: prev.phone || user.phone || "",
        address: prev.address || user.address || "",
      }));
      setPrefilled(true);
    }
  }, [user, prefilled]);

  function update(key, value) {
    setShipping((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  function validate() {
    const next = {};
    if (shipping.fullName.trim().length < 2) next.fullName = "Enter the recipient's full name";
    if (!/^[0-9+\-\s()]{5,30}$/.test(shipping.phone.trim())) next.phone = "Enter a valid phone number";
    if (shipping.address.trim().length < 5) next.address = "Enter your street address";
    if (shipping.city.trim().length < 2) next.city = "Enter your city";
    if (shipping.postalCode.trim() && !/^[A-Za-z0-9\-\s]{3,12}$/.test(shipping.postalCode.trim())) next.postalCode = "Enter a valid postal code";
    if (shipping.notes.length > 300) next.notes = "Notes must be 300 characters or fewer";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError("");
    if (!validate()) return;
    setSubmitting(true);
    try {
      const data = await apiFetch("/api/orders/checkout", {
        method: "POST",
        body: {
          listingId,
          shippingAddress: {
            fullName: shipping.fullName.trim(),
            phone: shipping.phone.trim(),
            address: shipping.address.trim(),
            city: shipping.city.trim(),
            postalCode: shipping.postalCode.trim(),
            notes: shipping.notes.trim(),
          },
        },
      });
      if (!data.url) throw new Error("Stripe did not return a checkout link. Please try again.");
      window.location.assign(data.url);
    } catch (error) {
      setSubmitError(error?.message || "Could not start checkout. Please try again.");
      toast.error(error?.message || "Could not start checkout");
      setSubmitting(false);
      if (error?.status === 404 || error?.status === 409) loadListing();
    }
  }

  const isOwner = Boolean(user && listing && user.id === listing.sellerId);
  const available = listing && listing.status === "approved" && listing.isActive;

  if (loading || authPending) {
    return (
      <div className="min-h-screen bg-background">
        <CheckoutHeader />
        <div className="shell grid gap-8 py-10 lg:grid-cols-[1.05fr_0.95fr]">
          <Skeleton className="h-[30rem] w-full rounded-[var(--radius)]" />
          <Skeleton className="h-[24rem] w-full rounded-[var(--radius)]" />
        </div>
      </div>
    );
  }

  if (loadError || !listing) {
    return (
      <div className="min-h-screen bg-background">
        <CheckoutHeader />
        <div className="shell py-16">
          <Card className="mx-auto max-w-lg">
            <div className="flex flex-col items-center gap-4 p-8 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-primary">
                <ShoppingBag className="size-6" aria-hidden="true" />
              </span>
              <h1 className="font-display text-2xl font-semibold">{loadError?.status === 404 ? "This listing is no longer available" : "Could not load this listing"}</h1>
              <p className="text-sm text-muted-foreground text-pretty">
                {loadError?.status === 404
                  ? "It may have sold or been paused by the seller. Browse other listings to find something similar."
                  : loadError?.message || "Please try again in a moment."}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="outline" onClick={loadListing}>Try again</Button>
                <Button asChild><Link href="/listings">Browse listings</Link></Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (isOwner) {
    return (
      <div className="min-h-screen bg-background">
        <CheckoutHeader />
        <div className="shell py-16">
          <Card className="mx-auto max-w-lg">
            <div className="flex flex-col items-center gap-4 p-8 text-center">
              <h1 className="font-display text-2xl font-semibold">This is your own listing</h1>
              <p className="text-sm text-muted-foreground">You can&apos;t buy an item you&apos;re selling. Manage it from your seller dashboard instead.</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild><Link href={`/dashboard/seller/listings/${listing.id}/edit`}>Edit listing</Link></Button>
                <Button asChild variant="outline"><Link href="/listings">Browse listings</Link></Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (!available) {
    return (
      <div className="min-h-screen bg-background">
        <CheckoutHeader />
        <div className="shell py-16">
          <Card className="mx-auto max-w-lg">
            <div className="flex flex-col items-center gap-4 p-8 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-warning-soft text-warning">
                <ShoppingBag className="size-6" aria-hidden="true" />
              </span>
              <h1 className="font-display text-2xl font-semibold">{listing.status === "sold" ? "This item has already sold" : "This listing is not available right now"}</h1>
              <p className="text-sm text-muted-foreground text-pretty">
                Only approved, available listings can be purchased. Have a look at similar items while you&apos;re here.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild><Link href="/listings">Browse listings</Link></Button>
                {listing.category ? (
                  <Button asChild variant="outline"><Link href={`/categories/${listing.category.id}`}>More in {listing.category.name}</Link></Button>
                ) : null}
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <CheckoutHeader />

      <div className="shell py-8 sm:py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Secure checkout</p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Almost yours</h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground text-pretty">
              Confirm where the item should be delivered. You&apos;ll finish payment on Stripe&apos;s secure checkout page — we never see or store your card details.
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href={`/listings/${listing.id}`}>
              <ArrowLeft aria-hidden="true" /> Back to listing
            </Link>
          </Button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          <Card>
            <div className="space-y-5 p-5 sm:p-7">
              <div>
                <h2 className="font-display text-2xl font-semibold">Shipping details</h2>
                <p className="mt-1 text-sm text-muted-foreground">The seller uses these details to deliver your order.</p>
              </div>

              {submitError ? (
                <div role="alert" className="rounded-[calc(var(--radius)-2px)] border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
                  {submitError}
                </div>
              ) : null}

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Full name" htmlFor="ship-name" error={errors.fullName} required className="sm:col-span-2">
                  <Input
                    id="ship-name"
                    value={shipping.fullName}
                    onChange={(event) => update("fullName", event.target.value)}
                    autoComplete="name"
                    placeholder="Ayesha Rahman"
                    aria-invalid={Boolean(errors.fullName)}
                  />
                </Field>
                <Field label="Phone number" htmlFor="ship-phone" error={errors.phone} required>
                  <Input
                    id="ship-phone"
                    type="tel"
                    value={shipping.phone}
                    onChange={(event) => update("phone", event.target.value)}
                    autoComplete="tel"
                    placeholder="+880 1XXX XXXXXX"
                    aria-invalid={Boolean(errors.phone)}
                  />
                </Field>
                <Field label="City" htmlFor="ship-city" error={errors.city} required>
                  <Input
                    id="ship-city"
                    value={shipping.city}
                    onChange={(event) => update("city", event.target.value)}
                    autoComplete="address-level2"
                    placeholder="Dhaka"
                    aria-invalid={Boolean(errors.city)}
                  />
                </Field>
                <Field label="Street address" htmlFor="ship-address" error={errors.address} required className="sm:col-span-2">
                  <Input
                    id="ship-address"
                    value={shipping.address}
                    onChange={(event) => update("address", event.target.value)}
                    autoComplete="street-address"
                    placeholder="House 12, Road 5, Dhanmondi"
                    aria-invalid={Boolean(errors.address)}
                  />
                </Field>
                <Field label="Postal code" htmlFor="ship-postal" error={errors.postalCode} hint="Optional">
                  <Input
                    id="ship-postal"
                    value={shipping.postalCode}
                    onChange={(event) => update("postalCode", event.target.value)}
                    autoComplete="postal-code"
                    placeholder="1209"
                    aria-invalid={Boolean(errors.postalCode)}
                  />
                </Field>
                <Field label="Delivery notes" htmlFor="ship-notes" error={errors.notes} hint={`Optional · ${shipping.notes.length}/300`} className="sm:col-span-2">
                  <Textarea
                    id="ship-notes"
                    value={shipping.notes}
                    onChange={(event) => update("notes", event.target.value)}
                    placeholder="Gate code, preferred delivery time, landmark…"
                    rows={3}
                    maxLength={300}
                    aria-invalid={Boolean(errors.notes)}
                  />
                </Field>
              </div>

              <div className="flex items-start gap-2.5 rounded-[calc(var(--radius)-2px)] bg-secondary/70 px-4 py-3 text-xs text-muted-foreground">
                <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <p className="text-pretty">
                  By continuing you agree to the <Link href="/terms" className="font-semibold text-primary link-underline">Terms &amp; Conditions</Link>. Your order is only confirmed after Stripe reports a successful payment to our server.
                </p>
              </div>

              <Button type="submit" size="lg" disabled={submitting} className="w-full">
                {submitting ? (
                  "Redirecting to Stripe…"
                ) : (
                  <>
                    <CreditCard aria-hidden="true" /> Continue to secure payment · {formatPrice(listing.price)}
                  </>
                )}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                You&apos;ll be redirected to Stripe Checkout. Test mode — use card 4242 4242 4242 4242, any future expiry and any CVC.
              </p>
            </div>
          </Card>

          <Card className="lg:sticky lg:top-24">
            <div className="space-y-5 p-5 sm:p-6">
              <h2 className="font-display text-xl font-semibold">Order summary</h2>
              <div className="flex gap-4">
                <img
                  src={resolveImage(listing.images?.[0])}
                  alt={listing.title}
                  onError={onImageError()}
                  className="size-24 shrink-0 rounded-[calc(var(--radius)-2px)] border border-border object-cover"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary">{conditionLabel(listing.condition)}</Badge>
                    {listing.category ? <Badge variant="outline">{listing.category.name}</Badge> : null}
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug">{listing.title}</h3>
                  {listing.seller ? <p className="mt-0.5 text-xs text-muted-foreground">Sold by {listing.seller.name}</p> : null}
                </div>
              </div>

              <dl className="space-y-2.5 border-t border-border pt-4 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Item price</dt>
                  <dd className="font-medium">{formatPrice(listing.price)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Delivery</dt>
                  <dd className="font-medium">Arranged with seller</dd>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <dt className="font-semibold">Total due today</dt>
                  <dd className="font-display text-2xl font-semibold">{formatPrice(listing.price)}</dd>
                </div>
              </dl>

              <ul className="space-y-2 rounded-[calc(var(--radius)-2px)] bg-secondary/60 p-4 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  Price is taken from the listing on our server, never from the browser.
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  The seller is notified only after Stripe confirms your payment.
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  If the item becomes unavailable before payment lands, you are refunded automatically.
                </li>
              </ul>
            </div>
          </Card>
        </form>
      </div>
    </div>
  );
}

function CheckoutHeader() {
  return (
    <header className="border-b border-border bg-card">
      <div className="shell flex h-16 items-center justify-between gap-4">
        <Logo />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success">
          <Lock className="size-3.5" aria-hidden="true" /> Secure checkout · Stripe
        </span>
      </div>
    </header>
  );
}
