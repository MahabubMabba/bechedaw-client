import Link from "next/link";
import { ArrowRight, BadgeCheck, CreditCard, HeartHandshake, Leaf, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "About",
  description: "Why Bechedaw.com exists: a calmer, reviewed community marketplace for pre-owned goods.",
};

const VALUES = [
  {
    icon: BadgeCheck,
    title: "Reviewed before it's real",
    text: "Seller applications and every new or edited listing pass through an admin review. Nothing goes live by accident.",
  },
  {
    icon: ShieldCheck,
    title: "Payments with a paper trail",
    text: "Checkout runs through Stripe. Orders are only marked paid by a signature-verified webhook, and refunds are handled by admins.",
  },
  {
    icon: HeartHandshake,
    title: "Reviews you can trust",
    text: "Only buyers with a delivered, paid order can leave a review — and only once. Ratings mean something here.",
  },
  {
    icon: Leaf,
    title: "A longer life for good things",
    text: "Every second-hand purchase keeps useful objects in circulation and out of landfill. That's the whole point.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-border/70">
        <div aria-hidden="true" className="grain pointer-events-none absolute inset-0 opacity-60" />
        <div className="shell relative py-14 sm:py-20">
          <div className="max-w-3xl">
            <p className="eyebrow">About Bechedaw</p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.5rem]">
              A marketplace built around <em className="font-light italic text-primary">trust, not noise.</em>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg">
              Bechedaw.com started with a simple frustration: buying and selling second-hand online felt like a gamble. Listings were
              unverified, sellers were anonymous, and payments had no safety net. We wanted a place where a good object changing hands
              felt as reliable as buying it new.
            </p>
          </div>
        </div>
      </section>

      <section className="shell py-14 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div>
            <p className="eyebrow">Our story</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Built like a small shop, scaled like a platform</h2>
          </div>
          <div className="space-y-5 text-[15px] leading-relaxed text-foreground/85 text-pretty">
            <p>
              Every seller on Bechedaw applies to join. An admin reviews their details before any selling tools unlock, so buyers know
              they are dealing with someone who has been checked in.
            </p>
            <p>
              Sellers can create, edit and pause listings, but nothing appears publicly until it has been approved. That one rule keeps
              the catalogue honest: if you can see it on Bechedaw, a person reviewed it and the item is actually available.
            </p>
            <p>
              Payments are processed by Stripe in test mode. The price always comes from our database — never from the browser — and
              orders are confirmed by a signed webhook before a seller is asked to ship. When something goes wrong, admins can issue a
              refund and the listing returns to the market automatically.
            </p>
            <p>
              And because shopping should feel personal, Bechedaw includes an AI assistant that helps you find the right listing. It
              only recommends real, approved items that are live on the marketplace at that moment — never invented products or prices.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-border/70 bg-card/60">
        <div className="shell py-14 sm:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">What we stand for</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Four rules we don&apos;t bend</h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {VALUES.map((value) => (
              <div key={value.title} className="surface flex gap-4 p-6">
                <span className="grid size-11 shrink-0 place-items-center rounded-[calc(var(--radius)-2px)] bg-accent-soft text-primary">
                  <value.icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-xl font-semibold">{value.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground text-pretty">{value.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="shell py-14 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-3">
          {[
            { icon: Sparkles, label: "AI-assisted discovery", text: "A Gemini-powered assistant that only recommends live listings." },
            { icon: CreditCard, label: "Stripe test checkout", text: "Card payments are simulated safely in Stripe test mode — no real money moves." },
            { icon: ShieldCheck, label: "Role-based dashboards", text: "Buyers, approved sellers and admins each get exactly the tools they need." },
          ].map((item) => (
            <div key={item.label} className="surface p-6">
              <item.icon className="size-5 text-primary" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold">{item.label}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground text-pretty">{item.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-[1.5rem] border border-border bg-card p-8 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Have something worth passing on?</h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground text-pretty">Join as a seller, or explore what&apos;s live on the marketplace today.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/become-seller">Become a seller <ArrowRight aria-hidden="true" /></Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/listings">Browse listings</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
