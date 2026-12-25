"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Info,
  Loader2,
  Star,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, ErrorState, Skeleton } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { apiFetch, publicFetch, uploadFile } from "@/lib/api";
import { CONDITIONS } from "@/lib/constants";
import { onImageError, resolveImage } from "@/lib/utils";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES = 5;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const EMPTY_FORM = {
  title: "",
  description: "",
  categoryId: "",
  condition: "used",
  price: "",
  location: "",
};

function isImageUrl(value) {
  if (typeof value !== "string") return false;
  if (value.startsWith("/uploads/") || value.startsWith("/api/uploads/")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function validate(form, images) {
  const errors = {};
  const title = form.title.trim();
  const description = form.description.trim();
  const location = form.location.trim();
  const priceText = String(form.price ?? "").trim();

  if (title.length < 3) errors.title = "Title must be at least 3 characters";
  else if (title.length > 100) errors.title = "Title must be 100 characters or fewer";

  if (description.length < 20) errors.description = "Describe your item in at least 20 characters";
  else if (description.length > 3000) errors.description = "Description must be 3000 characters or fewer";

  if (!form.categoryId) errors.categoryId = "Choose a category";
  if (!CONDITIONS.some((item) => item.value === form.condition)) errors.condition = "Choose a valid condition";

  if (!/^\d+(\.\d{1,2})?$/.test(priceText)) errors.price = "Enter a price like 49.99 (up to 2 decimal places)";
  else {
    const price = Number(priceText);
    if (!Number.isFinite(price) || price <= 0) errors.price = "Price must be greater than 0";
    else if (price > 1000000) errors.price = "Price cannot exceed 1,000,000";
  }

  if (location.length < 2) errors.location = "Where is the item located?";
  else if (location.length > 80) errors.location = "Location must be 80 characters or fewer";

  if (!images.length) errors.images = "Add at least one image";
  else if (images.length > MAX_IMAGES) errors.images = `You can add up to ${MAX_IMAGES} images`;
  else if (images.some((image) => !isImageUrl(image))) errors.images = "Each image must be a valid URL or an uploaded file";

  return errors;
}

export default function ListingForm({ mode = "create", listingId = null }) {
  const router = useRouter();
  const isEdit = mode === "edit";
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [images, setImages] = useState([]);
  const [imageUrl, setImageUrl] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [listingStatus, setListingStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [categoryResult, listingResult] = await Promise.all([
        publicFetch("/api/categories"),
        isEdit ? apiFetch(`/api/seller/listings/${listingId}`) : Promise.resolve(null),
      ]);
      setCategories(categoryResult.categories || []);
      if (listingResult?.listing) {
        const listing = listingResult.listing;
        setListingStatus(listing.status);
        setForm({
          title: listing.title || "",
          description: listing.description || "",
          categoryId: listing.categoryId || "",
          condition: listing.condition || "used",
          price: listing.price !== undefined && listing.price !== null ? String(listing.price) : "",
          location: listing.location || "",
        });
        setImages(Array.isArray(listing.images) ? listing.images : []);
      }
    } catch (requestError) {
      setLoadError(requestError?.message || "Could not load the listing form.");
    } finally {
      setLoading(false);
    }
  }, [isEdit, listingId]);

  useEffect(() => {
    load();
  }, [load]);

  const readOnly = isEdit && listingStatus === "sold";
  const willResubmit = isEdit && ["approved", "rejected"].includes(listingStatus);

  const categoryOptions = useMemo(() => {
    // Keep the listing's current category selectable even if it was later deactivated.
    const seen = new Set();
    const list = [];
    for (const category of categories) {
      const key = category.id || category._id;
      if (!key || seen.has(key)) continue;
      seen.add(key);
      list.push(category);
    }
    if (form.categoryId && !seen.has(form.categoryId)) {
      list.unshift({ id: form.categoryId, name: "Current category", isInactive: true });
    }
    return list;
  }, [categories, form.categoryId]);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  async function handleFiles(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) {
      toast.error(`You can add up to ${MAX_IMAGES} images`);
      return;
    }

    const accepted = [];
    for (const file of files.slice(0, remaining)) {
      if (!IMAGE_TYPES.includes(file.type)) {
        toast.error(`${file.name}: only JPG, PNG, WEBP or GIF images are allowed`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name} is larger than 5 MB`);
        continue;
      }
      accepted.push(file);
    }
    if (files.length > remaining) {
      toast.error(`Only ${remaining} more image${remaining === 1 ? "" : "s"} can be added — the limit is ${MAX_IMAGES} per listing`);
    }
    if (!accepted.length) return;

    setUploading(true);
    let added = 0;
    try {
      for (const file of accepted) {
        try {
          const result = await uploadFile(file, "image");
          setImages((prev) => (prev.length >= MAX_IMAGES ? prev : [...prev, result.url]));
          added += 1;
        } catch (uploadError) {
          toast.error(uploadError?.message || `Could not upload ${file.name}`);
        }
      }
      if (added > 0) {
        toast.success(`${added} image${added === 1 ? "" : "s"} uploaded`);
        setErrors((prev) => ({ ...prev, images: "" }));
      }
    } finally {
      setUploading(false);
    }
  }

  function addImageUrl() {
    const value = imageUrl.trim();
    if (!value) return;
    if (images.length >= MAX_IMAGES) {
      toast.error(`You can add up to ${MAX_IMAGES} images`);
      return;
    }
    if (!isImageUrl(value)) {
      toast.error("Enter a valid image URL starting with http:// or https://");
      return;
    }
    if (images.includes(value)) {
      toast.error("That image is already in your listing");
      return;
    }
    setImages((prev) => [...prev, value]);
    setImageUrl("");
    setErrors((prev) => ({ ...prev, images: "" }));
  }

  function removeImage(index) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  function makeCover(index) {
    if (index === 0) return;
    setImages((prev) => {
      const next = [...prev];
      const [picked] = next.splice(index, 1);
      return [picked, ...next];
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (readOnly) return;
    const next = validate(form, images);
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error("Please fix the highlighted fields");
      const firstKey = Object.keys(next)[0];
      document.getElementById(`listing-${firstKey}`)?.focus?.();
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        categoryId: form.categoryId,
        condition: form.condition,
        price: Number(form.price),
        location: form.location.trim(),
        images,
      };
      const result = isEdit
        ? await apiFetch(`/api/seller/listings/${listingId}`, { method: "PATCH", body: payload })
        : await apiFetch("/api/seller/listings", { method: "POST", body: payload });
      toast.success(result.message || (isEdit ? "Listing updated" : "Listing submitted for review"));
      router.push("/dashboard/seller/listings");
      router.refresh();
    } catch (requestError) {
      if (requestError?.errors?.length) {
        const mapped = {};
        for (const item of requestError.errors) mapped[item.field || item.path || "title"] = item.message;
        setErrors(mapped);
      }
      toast.error(requestError?.message || "Could not save your listing");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
          <div className="space-y-6">
            <Skeleton className="h-96 w-full rounded-[var(--radius)]" />
            <Skeleton className="h-64 w-full rounded-[var(--radius)]" />
          </div>
          <Skeleton className="h-72 w-full rounded-[var(--radius)]" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link href="/dashboard/seller/listings">
            <ArrowLeft aria-hidden="true" /> Back to my listings
          </Link>
        </Button>
        <ErrorState title="Could not load this page" message={loadError} onRetry={load} />
      </div>
    );
  }

  if (isEdit && !listingStatus) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link href="/dashboard/seller/listings">
            <ArrowLeft aria-hidden="true" /> Back to my listings
          </Link>
        </Button>
        <ErrorState title="Listing not found" message="This listing may have been deleted or belongs to another seller." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-3">
        <Link href="/dashboard/seller/listings">
          <ArrowLeft aria-hidden="true" /> Back to my listings
        </Link>
      </Button>

      <PageHeader
        eyebrow={isEdit ? "Edit listing" : "New listing"}
        title={isEdit ? "Edit your listing" : "Create a listing"}
        description={
          isEdit
            ? "Update the details buyers see. Photos, description and price all matter — be accurate and honest."
            : "Tell buyers what you're selling. New listings are reviewed by an admin before they appear in the marketplace."
        }
      />

      {readOnly ? (
        <div role="alert" className="surface flex items-start gap-3 border-destructive/35 bg-destructive/[0.06] p-4">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
          <div>
            <p className="font-display text-lg font-semibold">This listing has been sold</p>
            <p className="mt-0.5 text-sm text-muted-foreground text-pretty">
              Sold listings are closed and can no longer be edited, paused or resumed. You can still view it from your listings, or create a new
              listing for similar items.
            </p>
          </div>
        </div>
      ) : willResubmit ? (
        <div role="status" className="surface flex items-start gap-3 border-warning/40 bg-warning-soft/60 p-4">
          <Info className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
          <div>
            <p className="font-display text-lg font-semibold">Saving changes sends this listing back for review</p>
            <p className="mt-0.5 text-sm text-muted-foreground text-pretty">
              This listing is currently {listingStatus === "approved" ? "approved and visible to buyers" : "rejected"}. After you save, it becomes
              pending again and is hidden from the marketplace until an admin approves the updated details.
              {listingStatus === "approved"
                ? " If you only want to hide it for a while, pause it from My listings instead."
                : ""}
            </p>
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="grid gap-6 xl:grid-cols-[1fr_22rem] xl:items-start">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Item details</CardTitle>
              <CardDescription>Clear, specific titles and honest descriptions sell faster and get approved sooner.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <Field label="Title" htmlFor="listing-title" error={errors.title} hint={`${form.title.trim().length}/100 characters · at least 3`} required>
                <Input
                  id="listing-title"
                  value={form.title}
                  onChange={(event) => update("title", event.target.value)}
                  placeholder="e.g. Canon AE-1 35mm film camera with 50mm lens"
                  maxLength={100}
                  disabled={readOnly}
                  aria-invalid={Boolean(errors.title)}
                />
              </Field>

              <Field
                label="Description"
                htmlFor="listing-description"
                error={errors.description}
                hint={`${form.description.trim().length}/3000 characters · at least 20`}
                required
              >
                <Textarea
                  id="listing-description"
                  value={form.description}
                  onChange={(event) => update("description", event.target.value)}
                  rows={7}
                  maxLength={3000}
                  disabled={readOnly}
                  placeholder="Describe the item's condition, what's included, any flaws, how it's been used and why you're selling it."
                  aria-invalid={Boolean(errors.description)}
                />
              </Field>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Category" htmlFor="listing-categoryId" error={errors.categoryId} required>
                  <Select
                    id="listing-categoryId"
                    value={form.categoryId}
                    onChange={(event) => update("categoryId", event.target.value)}
                    disabled={readOnly}
                    aria-invalid={Boolean(errors.categoryId)}
                  >
                    <option value="" disabled>
                      {categoryOptions.length ? "Choose a category…" : "No categories available yet"}
                    </option>
                    {categoryOptions.map((category) => (
                      <option key={category.id || category._id} value={category.id || category._id}>
                        {category.name}
                        {category.isInactive ? " (inactive)" : ""}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Condition" htmlFor="listing-condition" error={errors.condition} required>
                  <Select
                    id="listing-condition"
                    value={form.condition}
                    onChange={(event) => update("condition", event.target.value)}
                    disabled={readOnly}
                    aria-invalid={Boolean(errors.condition)}
                  >
                    {CONDITIONS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Price (USD)" htmlFor="listing-price" error={errors.price} hint="Buyers pay this amount at Stripe Checkout." required>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground" aria-hidden="true">
                      $
                    </span>
                    <Input
                      id="listing-price"
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      max="1000000"
                      step="0.01"
                      value={form.price}
                      onChange={(event) => update("price", event.target.value)}
                      placeholder="0.00"
                      disabled={readOnly}
                      className="pl-8"
                      aria-invalid={Boolean(errors.price)}
                    />
                  </div>
                </Field>

                <Field label="Location" htmlFor="listing-location" error={errors.location} hint="City or area, e.g. Dhanmondi, Dhaka" required>
                  <Input
                    id="listing-location"
                    value={form.location}
                    onChange={(event) => update("location", event.target.value)}
                    placeholder="e.g. Dhanmondi, Dhaka"
                    maxLength={80}
                    disabled={readOnly}
                    aria-invalid={Boolean(errors.location)}
                  />
                </Field>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Photos</CardTitle>
              <CardDescription>
                Add 1 to {MAX_IMAGES} images. The first image is the cover shown in search results. JPG, PNG, WEBP or GIF, up to 5 MB each.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {images.length > 0 ? (
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {images.map((image, index) => (
                    <li key={`${image}-${index}`} className="group relative overflow-hidden rounded-[var(--radius)] border border-border bg-muted">
                      <img src={resolveImage(image)} alt={`Listing photo ${index + 1}`} onError={onImageError()} className="aspect-[4/3] w-full object-cover" />
                      {index === 0 ? (
                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
                          <Star className="size-3 fill-current" aria-hidden="true" /> Cover
                        </span>
                      ) : null}
                      {!readOnly ? (
                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/70 to-transparent p-2">
                          {index !== 0 ? (
                            <button
                              type="button"
                              onClick={() => makeCover(index)}
                              className="cursor-pointer rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#252925] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              Make cover
                            </button>
                          ) : (
                            <span />
                          )}
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            aria-label={`Remove photo ${index + 1}`}
                            className="grid size-7 cursor-pointer place-items-center rounded-full bg-white/95 text-destructive transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <X className="size-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}

              {!readOnly ? (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    className="sr-only"
                    onChange={handleFiles}
                    aria-label="Upload listing photos"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading || images.length >= MAX_IMAGES}
                    className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius)] border border-dashed border-border bg-background/50 px-4 py-8 text-center transition-colors hover:border-accent hover:bg-accent-soft/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {uploading ? (
                      <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="size-6 text-primary" aria-hidden="true" />
                    )}
                    <span className="text-sm font-semibold">
                      {uploading
                        ? "Uploading photos…"
                        : images.length >= MAX_IMAGES
                          ? `Maximum of ${MAX_IMAGES} photos reached`
                          : images.length === 0
                            ? "Click to upload photos"
                            : `Add more photos (${images.length}/${MAX_IMAGES})`}
                    </span>
                    <span className="text-xs text-muted-foreground">JPG, PNG, WEBP or GIF · up to 5 MB each · up to {MAX_IMAGES} photos</span>
                  </button>

                  <div className="space-y-2">
                    <label htmlFor="listing-image-url" className="text-sm font-medium leading-none">
                      Or add an image by URL
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Input
                        id="listing-image-url"
                        value={imageUrl}
                        onChange={(event) => setImageUrl(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            addImageUrl();
                          }
                        }}
                        placeholder="https://example.com/photo.jpg"
                        disabled={images.length >= MAX_IMAGES}
                        className="flex-1"
                      />
                      <Button type="button" variant="outline" onClick={addImageUrl} disabled={!imageUrl.trim() || images.length >= MAX_IMAGES}>
                        <Upload aria-hidden="true" /> Add URL
                      </Button>
                    </div>
                  </div>
                </>
              ) : null}

              {errors.images ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {errors.images}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button asChild variant="outline" size="lg">
              <Link href="/dashboard/seller/listings">Cancel</Link>
            </Button>
            {!readOnly ? (
              <Button type="submit" size="lg" disabled={saving || uploading}>
                {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />}
                {saving ? "Saving…" : isEdit ? (willResubmit ? "Save & resubmit for review" : "Save changes") : "Submit for review"}
              </Button>
            ) : null}
          </div>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="size-4 text-primary" aria-hidden="true" /> How review works
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <div className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft font-display text-sm font-semibold text-primary">1</span>
                <p className="text-pretty">
                  <span className="font-semibold text-foreground">You submit.</span> Your listing is saved as pending and stays hidden from buyers.
                </p>
              </div>
              <div className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft font-display text-sm font-semibold text-primary">2</span>
                <p className="text-pretty">
                  <span className="font-semibold text-foreground">An admin reviews.</span> They check the photos, description and price against our
                  guidelines.
                </p>
              </div>
              <div className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft font-display text-sm font-semibold text-primary">3</span>
                <p className="text-pretty">
                  <span className="font-semibold text-foreground">It goes live.</span> Approved listings appear in search and can be bought. If
                  something needs fixing, you&apos;ll get the reason in your notifications.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-primary" aria-hidden="true" /> Tips for a quick approval
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
              <p>· Use real photos of the actual item — sharp, well-lit and showing any flaws.</p>
              <p>· Mention what&apos;s included (box, charger, accessories) and any defects.</p>
              <p>· Pick the most accurate category and condition.</p>
              <p>· Price fairly — compare with similar listings on Bechedaw.</p>
              <p>· Never list prohibited, counterfeit or unsafe items.</p>
              <p className="pt-1">
                <Link href="/terms" className="font-semibold text-primary link-underline">
                  Read the marketplace rules
                </Link>
              </p>
            </CardContent>
          </Card>
        </aside>
      </form>
    </div>
  );
}
