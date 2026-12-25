"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { publicFetch } from "@/lib/api";
import { onImageError, resolveImage } from "@/lib/utils";

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await publicFetch("/api/categories");
      setCategories(data.categories || []);
    } catch (requestError) {
      setError(requestError?.message || "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="shell py-10 sm:py-14">
      <header className="max-w-2xl">
        <p className="eyebrow">Categories</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[2.75rem]">Every corner of the market</h1>
        <p className="mt-3 text-base text-muted-foreground text-pretty">
          From cameras to armchairs — pick a category to see what approved sellers have listed right now.
        </p>
      </header>

      <div className="mt-10">
        {error ? (
          <ErrorState title="Could not load categories" message={error} onRetry={load} />
        ) : loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="surface overflow-hidden">
                <Skeleton className="aspect-[16/9] w-full rounded-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="No categories yet"
            description="Categories are managed by admins. Check back shortly or browse all listings in the meantime."
            action={
              <Button asChild variant="outline">
                <Link href="/listings">Browse all listings</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.id}`}
                className="group surface flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-accent/50 hover:shadow-[var(--shadow-lift)]"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-accent-soft">
                  {category.image ? (
                    <img
                      src={resolveImage(category.image)}
                      alt=""
                      loading="lazy"
                      onError={onImageError()}
                      className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <span className="grid size-full place-items-center font-display text-6xl font-semibold text-primary/70">{category.name.charAt(0)}</span>
                  )}
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                    {category.listingCount} listing{category.listingCount === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-2xl font-semibold tracking-tight">{category.name}</h2>
                    <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden="true" />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground text-pretty">{category.description}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
