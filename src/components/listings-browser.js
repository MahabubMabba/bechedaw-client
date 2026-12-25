"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Filter, Search, SlidersHorizontal, X } from "lucide-react";
import ListingCard, { ListingCardSkeleton } from "@/components/listing-card";
import Pagination from "@/components/pagination";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, ErrorState, Skeleton } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { publicFetch } from "@/lib/api";
import { CONDITIONS, SORT_OPTIONS } from "@/lib/constants";
import { cn, conditionLabel, formatPrice } from "@/lib/utils";

const FILTER_KEYS = ["q", "category", "condition", "minPrice", "maxPrice", "location"];

export default function ListingsBrowser({ title, description, eyebrow = "Marketplace", fixedCategory = null, hideFilters = false }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();
  const params = useMemo(() => new URLSearchParams(paramsKey), [paramsKey]);

  const q = params.get("q") || "";
  const category = fixedCategory?.id || params.get("category") || "";
  const condition = params.get("condition") || "";
  const minPrice = params.get("minPrice") || "";
  const maxPrice = params.get("maxPrice") || "";
  const location = params.get("location") || "";
  const sort = params.get("sort") || "newest";
  const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);

  const [filters, setFilters] = useState({ q, category, condition, minPrice, maxPrice, location });
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const resultsRef = useRef(null);

  useEffect(() => {
    setFilters({ q, category, condition, minPrice, maxPrice, location });
  }, [q, category, condition, minPrice, maxPrice, location]);

  useEffect(() => {
    if (hideFilters) return;
    publicFetch("/api/categories")
      .then((result) => setCategories(result.categories || []))
      .catch(() => setCategories([]));
  }, [hideFilters]);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError("");
    const apiParams = new URLSearchParams();
    apiParams.set("limit", "12");
    if (q) apiParams.set("search", q);
    if (category) apiParams.set("category", category);
    if (condition) apiParams.set("condition", condition);
    if (minPrice) apiParams.set("minPrice", minPrice);
    if (maxPrice) apiParams.set("maxPrice", maxPrice);
    if (location) apiParams.set("location", location);
    if (sort) apiParams.set("sort", sort);
    apiParams.set("page", String(page));
    try {
      const result = await publicFetch(`/api/listings?${apiParams.toString()}`);
      setData(result);
    } catch (requestError) {
      setError(requestError?.message || "Could not load listings right now.");
    } finally {
      setLoading(false);
    }
  }, [q, category, condition, minPrice, maxPrice, location, sort, page]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  function pushParams(updates, { resetPage = true } = {}) {
    const next = new URLSearchParams(paramsKey);
    for (const [key, value] of Object.entries(updates)) {
      if (value === "" || value === null || value === undefined) next.delete(key);
      else next.set(key, String(value));
    }
    if (resetPage) next.delete("page");
    const query = next.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function applyFilters(event) {
    event.preventDefault();
    pushParams({
      q: filters.q.trim(),
      category: fixedCategory ? "" : filters.category,
      condition: filters.condition,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      location: filters.location.trim(),
    });
  }

  function clearAll() {
    router.push(pathname, { scroll: false });
  }

  function clearSingle(key) {
    pushParams({ [key]: "" });
  }

  function changePage(nextPage) {
    pushParams({ page: nextPage > 1 ? nextPage : "" }, { resetPage: false });
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const activeChips = [];
  if (q) activeChips.push({ key: "q", label: `“${q}”` });
  if (category && !fixedCategory) {
    activeChips.push({ key: "category", label: categories.find((item) => item.id === category)?.name || "Category" });
  }
  if (condition) activeChips.push({ key: "condition", label: conditionLabel(condition) });
  if (minPrice || maxPrice) {
    activeChips.push({
      key: "price",
      label: minPrice && maxPrice ? `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}` : minPrice ? `From ${formatPrice(minPrice)}` : `Up to ${formatPrice(maxPrice)}`,
    });
  }
  if (location) activeChips.push({ key: "location", label: location });

  const items = data?.items || [];
  const pagination = data?.pagination || null;
  const showFilterForm = !hideFilters;

  return (
    <div className="shell py-10 sm:py-14">
      <header className="max-w-3xl">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[2.75rem]">{title}</h1>
        {description ? <p className="mt-3 text-base text-muted-foreground text-pretty">{description}</p> : null}
      </header>

      <div className={cn("mt-8 grid gap-6", showFilterForm && "lg:grid-cols-[17rem_1fr] lg:items-start lg:gap-8")}>
        {showFilterForm ? (
          <Card className="lg:sticky lg:top-24">
            <form onSubmit={applyFilters} className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                  <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
                  Filters
                </h2>
                {activeChips.length > 0 ? (
                  <button type="button" onClick={clearAll} className="cursor-pointer text-xs font-semibold text-primary link-underline">
                    Clear all
                  </button>
                ) : null}
              </div>

              <Field label="Keyword" htmlFor="filter-q">
                <Input
                  id="filter-q"
                  type="search"
                  value={filters.q}
                  onChange={(event) => setFilters((prev) => ({ ...prev, q: event.target.value }))}
                  placeholder="e.g. camera, desk lamp"
                />
              </Field>

              {!fixedCategory ? (
                <Field label="Category" htmlFor="filter-category">
                  <Select
                    id="filter-category"
                    value={filters.category}
                    onChange={(event) => setFilters((prev) => ({ ...prev, category: event.target.value }))}
                  >
                    <option value="">All categories</option>
                    {categories.map((item) => (
                      <option key={item.id || item._id} value={item.id}>
                        {item.name} ({item.listingCount})
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : null}

              <Field label="Condition" htmlFor="filter-condition">
                <Select
                  id="filter-condition"
                  value={filters.condition}
                  onChange={(event) => setFilters((prev) => ({ ...prev, condition: event.target.value }))}
                >
                  <option value="">Any condition</option>
                  {CONDITIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <div>
                <p className="text-sm font-medium leading-none">Price range (USD)</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="filter-min" className="sr-only">Minimum price</label>
                    <Input
                      id="filter-min"
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      placeholder="Min"
                      value={filters.minPrice}
                      onChange={(event) => setFilters((prev) => ({ ...prev, minPrice: event.target.value }))}
                    />
                  </div>
                  <div>
                    <label htmlFor="filter-max" className="sr-only">Maximum price</label>
                    <Input
                      id="filter-max"
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      placeholder="Max"
                      value={filters.maxPrice}
                      onChange={(event) => setFilters((prev) => ({ ...prev, maxPrice: event.target.value }))}
                    />
                  </div>
                </div>
              </div>

              <Field label="Location" htmlFor="filter-location">
                <Input
                  id="filter-location"
                  value={filters.location}
                  onChange={(event) => setFilters((prev) => ({ ...prev, location: event.target.value }))}
                  placeholder="e.g. Dhaka"
                />
              </Field>

              <div className="flex gap-2 pt-1">
                <Button type="submit" className="flex-1">
                  <Filter aria-hidden="true" />
                  Apply filters
                </Button>
              </div>
            </form>
          </Card>
        ) : null}

        <div ref={resultsRef} className="min-w-0 scroll-mt-24">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-h-6 text-sm text-muted-foreground" aria-live="polite">
              {loading ? (
                <Skeleton className="h-4 w-36" />
              ) : pagination ? (
                <p>
                  <span className="font-semibold text-foreground">{pagination.total}</span> listing{pagination.total === 1 ? "" : "s"} found
                </p>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-sm text-muted-foreground">Sort by</label>
              <Select
                id="sort-select"
                value={sort}
                onChange={(event) => pushParams({ sort: event.target.value === "newest" ? "" : event.target.value })}
                className="h-10 w-48"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {activeChips.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => {
                    if (chip.key === "price") pushParams({ minPrice: "", maxPrice: "" });
                    else clearSingle(chip.key);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  {chip.label}
                  <X className="size-3" aria-hidden="true" />
                  <span className="sr-only">Remove filter</span>
                </button>
              ))}
            </div>
          ) : null}

          <div className="mt-6">
            {error ? (
              <ErrorState title="Could not load listings" message={error} onRetry={loadListings} />
            ) : loading ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <ListingCardSkeleton key={index} />
                ))}
              </div>
            ) : items.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No listings match your search"
                description="Try removing a filter, widening the price range, or searching for a different keyword."
                action={
                  <Button variant="outline" onClick={clearAll}>
                    Clear all filters
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            )}
          </div>

          {!loading && !error && pagination ? (
            <Pagination pagination={pagination} onPageChange={changePage} className="mt-10" />
          ) : null}
        </div>
      </div>
    </div>
  );
}
