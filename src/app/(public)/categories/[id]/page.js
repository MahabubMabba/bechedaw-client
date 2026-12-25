"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import ListingsBrowser from "@/components/listings-browser";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { publicFetch } from "@/lib/api";

function CategoryContent() {
  const params = useParams();
  const id = params?.id;
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const data = await publicFetch(`/api/categories/${id}`);
      setCategory(data.category);
    } catch (requestError) {
      setError(requestError?.status === 404 ? "This category does not exist or is no longer available." : requestError?.message || "Could not load this category.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="shell py-14">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-4 h-10 w-72 max-w-full" />
        <Skeleton className="mt-3 h-4 w-full max-w-xl" />
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="aspect-[4/4.4] w-full rounded-[var(--radius)]" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !category) {
    return (
      <div className="shell py-16">
        <div className="surface mx-auto flex max-w-lg flex-col items-center gap-4 px-6 py-12 text-center">
          <h1 className="font-display text-2xl font-semibold">Category unavailable</h1>
          <p className="text-sm text-muted-foreground">{error || "This category could not be found."}</p>
          <Button asChild variant="outline">
            <Link href="/categories">
              <ArrowLeft aria-hidden="true" /> All categories
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <ListingsBrowser
      eyebrow="Category"
      title={category.name}
      description={category.description}
      fixedCategory={{ id: category.id, name: category.name }}
    />
  );
}

export default function CategoryPage() {
  return (
    <Suspense
      fallback={
        <div className="shell py-14">
          <Skeleton className="h-10 w-72 max-w-full" />
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="aspect-[4/4.4] w-full rounded-[var(--radius)]" />
            ))}
          </div>
        </div>
      }
    >
      <CategoryContent />
    </Suspense>
  );
}
