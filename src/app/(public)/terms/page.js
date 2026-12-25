import Link from "next/link";

export const metadata = {
  title: "Terms & Conditions",
  description: "The terms that apply when you buy or sell on Bechedaw.com.",
};

const SECTIONS = [
  {
    title: "1. Using Bechedaw",
    body: [
      "Bechedaw.com is a community marketplace for pre-owned goods. By creating an account you agree to use the platform honestly, keep your login details private, and provide accurate information about yourself and anything you list.",
      "You must be old enough to enter a binding contract in your jurisdiction to buy or sell. Accounts that are suspended by an administrator lose access to buyer and seller features immediately.",
    ],
  },
  {
    title: "2. Buyer accounts",
    body: [
      "Buyer accounts can browse approved listings, save items to a wishlist, place orders, confirm delivery and leave one review per delivered order. Only listings that are approved by an admin and marked available can be purchased.",
      "You may also apply to become a seller at any time from your dashboard. Your buyer account stays active while your application is reviewed.",
    ],
  },
  {
    title: "3. Seller accounts and applications",
    body: [
      "Selling requires an admin-approved seller account. When you apply, you provide a business or shop name, a description of what you sell, and a verification document. Pending and rejected applicants cannot access seller tools.",
      "Approved sellers may create listings, edit them, pause availability and manage orders. New and edited listings are hidden from the public until an admin approves the latest content. Bechedaw may reject or remove listings that are misleading, prohibited or unsafe.",
    ],
  },
  {
    title: "4. Orders and payments",
    body: [
      "Prices are shown and charged in US dollars (USD). The amount charged always comes from the listing stored on our servers at checkout time — never from data supplied by your browser.",
      "Payments are processed by Stripe. This project runs Stripe in test mode, which means no real money is transferred. An order is only marked as paid after Stripe confirms payment through a signature-verified webhook; visiting the payment success page alone never marks an order as paid.",
      "Each listing can be sold once. If a payment completes for a listing that has already become unavailable, the payment is automatically refunded or escalated to an administrator.",
    ],
  },
  {
    title: "5. Shipping, delivery and reviews",
    body: [
      "After payment is confirmed, the seller marks the order as shipped. The buyer confirms delivery once the item arrives, which completes the order and unlocks the ability to leave one review.",
      "Reviews must be honest and respectful. Administrators may remove reviews that violate these terms. Sellers are notified when they receive a review.",
    ],
  },
  {
    title: "6. Refunds and cancellations",
    body: [
      "Unpaid orders can be cancelled by the buyer before payment is completed. Paid orders are refunded by administrators through Stripe when appropriate; once a refund is issued, the order and its payment are marked as refunded and the listing may return to the marketplace.",
      "Refunds in test mode are simulated by Stripe and may take several business days to appear on a statement in live mode.",
    ],
  },
  {
    title: "7. The Bechedaw AI assistant",
    body: [
      "The shopping assistant is an optional helper. It only receives data about approved, available listings and is instructed to recommend only those listings. Answers are generated automatically and may occasionally be incomplete, so always check the listing page before buying.",
    ],
  },
  {
    title: "8. Changes to these terms",
    body: [
      "We may update these terms as the marketplace evolves. Material changes will be reflected on this page. Continuing to use Bechedaw after an update means you accept the revised terms.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="shell py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow">Legal</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[2.75rem]">Terms &amp; Conditions</h1>
        <p className="mt-3 text-sm text-muted-foreground">Last updated: December 2026</p>

        <div className="mt-8 space-y-8">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">{section.title}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph.slice(0, 40)} className="mt-3 text-[15px] leading-relaxed text-foreground/85 text-pretty">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>

        <div className="surface mt-10 flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <p className="text-sm text-muted-foreground">Still have a question about these terms?</p>
          <Link href="/contact" className="text-sm font-semibold text-primary link-underline">Contact us →</Link>
        </div>
      </div>
    </div>
  );
}
