import { Suspense } from "react";
import ListingsBrowser from "@/components/listings-browser";
import { Skeleton } from "@/components/ui/card";

export const metadata = {
  title: "Search",
  description: "Search approved listings on Bechedaw.com.",
};

function SearchFallback() {
  return (
    <div className="shell py-14">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-3 h-10 w-64 max-w-full" />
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

export default function SearchPage() {
  return (
    <Suspense fallback={<SearchFallback />}>
      <ListingsBrowser
        eyebrow="Search"
        title="Search the marketplace"
        description="Results update as you refine the keyword, category, condition, price range or location."
      />
    </Suspense>
  );
}
