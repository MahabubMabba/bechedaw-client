import { Suspense } from "react";
import ListingsBrowser from "@/components/listings-browser";
import { Skeleton } from "@/components/ui/card";

export const metadata = {
  title: "Browse Listings",
  description: "Browse approved pre-owned listings on Bechedaw.com — search, filter by category, condition and price.",
};

function BrowseFallback() {
  return (
    <div className="shell py-14">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="mt-3 h-10 w-72 max-w-full" />
      <Skeleton className="mt-3 h-4 w-full max-w-xl" />
      <div className="mt-10 grid gap-6 lg:grid-cols-[17rem_1fr]">
        <Skeleton className="hidden h-[28rem] w-full rounded-[var(--radius)] lg:block" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="aspect-[4/4.4] w-full rounded-[var(--radius)]" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ListingsPage() {
  return (
    <Suspense fallback={<BrowseFallback />}>
      <ListingsBrowser
        eyebrow="Marketplace"
        title="Browse listings"
        description="Every item here has been approved by an admin and is currently available. Use the filters to narrow things down."
      />
    </Suspense>
  );
}
