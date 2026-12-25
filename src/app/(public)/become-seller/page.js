import Link from "next/link";
import { ArrowRight, BadgeCheck, CheckCircle2, ClipboardCheck, LineChart, ShieldCheck, Store, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Become a Seller",
  description: "Apply for an approved Bechedaw seller account and start listing pre-owned goods.",
};

const STEPS = [
  { icon: ClipboardCheck, title: "Apply in a few minutes", text: "Create a seller account with your shop name and a short description of what you plan to sell, or upgrade your existing buyer account." },
  { icon: ShieldCheck, title: "Wait for admin review", text: "An admin checks your application. While it is pending you can still shop, save favourites and track orders as a buyer." },
  { icon: Store, title: "Publish your first listing", text: "Once approved, add photos, a fair price and an honest description. New listings go live after an admin approves them." },
  { icon: LineChart, title: "Sell, ship and grow", text: "Mark paid orders as shipped, watch views and revenue in your analytics, and build a rating buyers trust." },
];

const PERKS = [
  { icon: Wallet, title: "Clear earnings view", text: "Every paid order appears in your payments list with its Stripe reference, so you always know what sold for how much." },
  { icon: BadgeCheck, title: "Verified seller badge", text: "Approved sellers are labelled across the marketplace, which helps buyers feel confident clicking Buy Now." },
  { icon: LineChart, title: "Real analytics", text: "Listing views, sales, revenue trends and top-performing listings — computed from your actual orders in MongoDB." },
];

export default function BecomeSellerPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-border/70">
        <div aria-hidden="true" className="grain pointer-events-none absolute inset-0 opacity-60" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-0 size-[24rem] rounded-full bg-accent/15 blur-3xl" />
        <div className="shell relative grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="eyebrow">Sell on Bechedaw</p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.04] tracking-tight sm:text-5xl lg:text-[3.4rem]">
              Your pre-loved things are <em className="font-light italic text-primary">someone&apos;s next favourite.</em>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg">
              Bechedaw sellers are reviewed by an admin before they can list, which is exactly why buyers here trust the catalogue. If
              you have good things to pass on, we would love to have you.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/register?type=seller">
                  Apply as a seller <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login?redirect=/dashboard/user/become-seller">I already have an account</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Already signed in? Open{" "}
              <Link href="/dashboard" className="font-semibold text-primary link-underline">your dashboard</Link>{" "}
              and choose “Become a seller” from the menu.
            </p>
          </div>

          <div className="relative rounded-[1.5rem] border border-border bg-card p-6 shadow-[var(--shadow-lift)] sm:p-8">
            <p className="eyebrow">What you get</p>
            <ul className="mt-5 space-y-4">
              {[
                "A seller dashboard with listings, sales, payments and analytics",
                "Admin-reviewed listings that buyers know are live and real",
                "Stripe-powered checkout with webhook-verified orders",
                "In-app notifications for orders, reviews and approvals",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-foreground/90">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-[var(--radius)] bg-accent-soft p-4 text-sm text-foreground/85 text-pretty">
              <span className="font-semibold">Good to know:</span> Bechedaw takes listing quality seriously. Listings can be paused by
              you at any time, and admins can reject or remove content that breaks the rules.
            </div>
          </div>
        </div>
      </section>

      <section className="shell py-14 sm:py-20">
        <div className="max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">From application to first sale</h2>
        </div>
        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-[calc(var(--radius)-2px)] bg-accent-soft text-primary">
                  <step.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-display text-3xl font-light italic text-accent">0{index + 1}</span>
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-border/70 bg-card/60">
        <div className="shell py-14 sm:py-20">
          <div className="grid gap-5 md:grid-cols-3">
            {PERKS.map((perk) => (
              <div key={perk.title} className="surface p-6">
                <span className="grid size-11 place-items-center rounded-[calc(var(--radius)-2px)] bg-accent-soft text-primary">
                  <perk.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold">{perk.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">{perk.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="shell py-14 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Seller questions, answered</h2>
          <div className="mt-8 divide-y divide-border rounded-[var(--radius)] border border-border bg-card">
            {[
              {
                q: "How long does approval take?",
                a: "Applications are reviewed manually by an admin. You will receive an in-app notification as soon as a decision is made. If approved, seller tools unlock immediately.",
              },
              {
                q: "What if my application is rejected?",
                a: "You will receive a notification with the reviewer's note. If you signed up as a seller you can update your details and reapply from your seller dashboard; buyers can reapply from the Become a Seller page.",
              },
              {
                q: "Why is my listing pending?",
                a: "Every new listing — and every edit to an approved listing — is reviewed by an admin before it goes live. You will be notified when it is approved or if changes are needed.",
              },
              {
                q: "When am I paid?",
                a: "This project processes payments through Stripe in test mode, so no real payouts occur. Each paid order is recorded in your seller payments view with its amount and Stripe reference.",
              },
            ].map((item) => (
              <details key={item.q} className="group p-5 sm:p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-semibold">
                  {item.q}
                  <span className="text-xl font-light text-primary transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground text-pretty">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
