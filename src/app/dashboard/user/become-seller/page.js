"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  Loader2,
  ShieldCheck,
  Store,
  Upload,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, ErrorState, Skeleton } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { apiFetch, uploadFile } from "@/lib/api";
import { formatDateTime, onImageError, resolveImage } from "@/lib/utils";

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const DOCUMENT_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];

const EMPTY_FORM = { businessName: "", businessDescription: "", nidOrDocument: "" };

function isImageUrl(url = "") {
  return /\.(jpe?g|png|webp|gif)(\?.*)?$/i.test(url) || /^https?:\/\/images\.unsplash\.com\//i.test(url);
}

export default function BecomeSellerPage() {
  const { refreshUser } = useAuth();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);
  const [uploadedName, setUploadedName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const result = await apiFetch("/api/seller-applications/me");
      setApplication(result.application);
      if (result.application?.status === "rejected") {
        setForm({
          businessName: result.application.businessName || "",
          businessDescription: result.application.businessDescription || "",
          nidOrDocument: "",
        });
      }
    } catch (requestError) {
      setLoadError(requestError?.message || "Could not load your application status.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  async function handleDocumentPick(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!DOCUMENT_TYPES.includes(file.type)) {
      toast.error("Upload a JPG, PNG, WEBP, GIF or PDF file");
      return;
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      toast.error("Document must be 5 MB or smaller");
      return;
    }
    setUploading(true);
    try {
      const result = await uploadFile(file, "document");
      setForm((prev) => ({ ...prev, nidOrDocument: result.url }));
      setUploadedName(result.name || file.name);
      setErrors((prev) => ({ ...prev, nidOrDocument: "" }));
      toast.success("Document uploaded");
    } catch (error) {
      toast.error(error?.message || "Could not upload the document");
    } finally {
      setUploading(false);
    }
  }

  function validate() {
    const next = {};
    if (form.businessName.trim().length < 2) next.businessName = "Business or shop name must be at least 2 characters";
    if (form.businessName.trim().length > 80) next.businessName = "Business name must be 80 characters or fewer";
    if (form.businessDescription.trim().length < 20) next.businessDescription = "Tell us a little more about what you sell (at least 20 characters)";
    if (form.businessDescription.trim().length > 1000) next.businessDescription = "Description must be 1000 characters or fewer";
    if (!form.nidOrDocument) next.nidOrDocument = "Upload an ID or verification document";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const result = await apiFetch("/api/seller-applications", {
        method: "POST",
        body: {
          businessName: form.businessName.trim(),
          businessDescription: form.businessDescription.trim(),
          nidOrDocument: form.nidOrDocument,
        },
      });
      toast.success(result.message || "Seller application submitted", {
        description: "An admin will review it shortly. You'll get a notification with the decision.",
      });
      setApplication(result.application);
      setForm(EMPTY_FORM);
      setUploadedName("");
      refreshUser();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      if (error?.errors?.length) {
        const mapped = {};
        for (const item of error.errors) mapped[item.field || "businessName"] = item.message;
        setErrors(mapped);
      }
      toast.error(error?.message || "Could not submit your application");
      if (error?.status === 409) load();
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <Skeleton className="h-[28rem] w-full rounded-[var(--radius)]" />
          <Skeleton className="h-72 w-full rounded-[var(--radius)]" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Selling" title="Become a seller" />
        <ErrorState title="Could not load your application status" message={loadError} onRetry={load} />
      </div>
    );
  }

  const pending = application?.status === "pending";
  const rejected = application?.status === "rejected";

  if (pending) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Selling" title="Become a seller" description="Your application is in the review queue." />
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
          <Card className="border-warning/40">
            <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center">
              <span className="grid size-16 place-items-center rounded-full bg-warning-soft text-warning">
                <Clock className="size-8" aria-hidden="true" />
              </span>
              <p className="eyebrow">Application pending</p>
              <h2 className="font-display text-3xl font-semibold tracking-tight">Your seller application is under review</h2>
              <p className="max-w-lg text-sm text-muted-foreground text-pretty">
                Thanks for applying! An admin will review your details and verification document. You&apos;ll receive a notification as soon as
                there is a decision — no need to submit the form again.
              </p>
              <dl className="mt-2 grid w-full max-w-lg gap-3 rounded-[var(--radius)] border border-border bg-background/60 p-4 text-left text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Business name</dt>
                  <dd className="mt-1 font-semibold">{application.businessName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Submitted</dt>
                  <dd className="mt-1 font-semibold">{formatDateTime(application.createdAt)}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">What you&apos;ll sell</dt>
                  <dd className="mt-1 text-muted-foreground text-pretty">{application.businessDescription}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Verification document</dt>
                  <dd className="mt-1">
                    <a href={application.nidOrDocument} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-primary link-underline">
                      <FileText className="size-4" aria-hidden="true" /> View submitted document
                    </a>
                  </dd>
                </div>
              </dl>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <Button asChild>
                  <Link href="/listings">Keep browsing</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/dashboard/user/orders">My orders</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
          <NextStepsCard />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Selling"
        title={rejected ? "Re-apply to become a seller" : "Become a seller"}
        description="Tell us about the things you plan to sell. Every application is reviewed by an admin before seller tools unlock."
      />

      {rejected ? (
        <div role="alert" className="surface flex flex-col gap-3 border-destructive/35 bg-destructive/[0.06] p-4 sm:flex-row sm:items-start">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-destructive/12 text-destructive">
            <XCircle className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold">Your previous application was not approved</p>
            {application.reviewNote ? (
              <p className="mt-1 text-sm text-foreground/85 text-pretty">
                <span className="font-semibold">Reviewer note:</span> {application.reviewNote}
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">No note was left. You can update your details below and apply again.</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">Reviewed {formatDateTime(application.reviewedAt)} · You can submit a new application below.</p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="size-5 text-primary" aria-hidden="true" /> Seller application
            </CardTitle>
            <CardDescription>Fields marked with * are required. Your document is only visible to admins.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <Field label="Business or shop name" htmlFor="app-business" error={errors.businessName} hint={`${form.businessName.trim().length}/80 characters`} required>
                <Input
                  id="app-business"
                  value={form.businessName}
                  onChange={(event) => update("businessName", event.target.value)}
                  placeholder="e.g. Dhaka Vintage Optics"
                  maxLength={80}
                  aria-invalid={Boolean(errors.businessName)}
                />
              </Field>

              <Field
                label="What will you sell?"
                htmlFor="app-description"
                error={errors.businessDescription}
                hint={`${form.businessDescription.trim().length}/1000 characters · at least 20`}
                required
              >
                <Textarea
                  id="app-description"
                  value={form.businessDescription}
                  onChange={(event) => update("businessDescription", event.target.value)}
                  rows={5}
                  maxLength={1000}
                  placeholder="Describe the kinds of pre-owned items you plan to list, where they come from, and how you handle delivery."
                  aria-invalid={Boolean(errors.businessDescription)}
                />
              </Field>

              <div className="space-y-2">
                <p className="text-sm font-medium leading-none">
                  ID or verification document <span className="text-destructive" aria-hidden="true">*</span>
                </p>
                <p className="text-xs text-muted-foreground">National ID, passport, trade licence or similar. JPG, PNG, WEBP, GIF or PDF up to 5 MB.</p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                  className="sr-only"
                  onChange={handleDocumentPick}
                  aria-label="Upload verification document"
                />

                {form.nidOrDocument ? (
                  <div className="flex flex-col gap-4 rounded-[var(--radius)] border border-success/35 bg-success-soft/40 p-4 sm:flex-row sm:items-center">
                    {isImageUrl(form.nidOrDocument) ? (
                      <img src={resolveImage(form.nidOrDocument)} alt="Uploaded verification document" onError={onImageError()} className="h-24 w-36 shrink-0 rounded-[calc(var(--radius)-2px)] border border-border object-cover" />
                    ) : (
                      <span className="grid h-24 w-36 shrink-0 place-items-center rounded-[calc(var(--radius)-2px)] border border-border bg-card text-primary">
                        <FileText className="size-8" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-success">
                        <CheckCircle2 className="size-4" aria-hidden="true" /> Document uploaded
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">{uploadedName || "Uploaded file"}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Button asChild variant="outline" size="sm">
                          <a href={form.nidOrDocument} target="_blank" rel="noreferrer">View file</a>
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                          Replace
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => {
                            setForm((prev) => ({ ...prev, nidOrDocument: "" }));
                            setUploadedName("");
                          }}
                          disabled={uploading}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius)] border border-dashed border-border bg-background/50 px-4 py-8 text-center transition-colors hover:border-accent hover:bg-accent-soft/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait disabled:opacity-70"
                  >
                    {uploading ? <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" /> : <Upload className="size-6 text-primary" aria-hidden="true" />}
                    <span className="text-sm font-semibold">{uploading ? "Uploading document…" : "Click to upload your document"}</span>
                    <span className="text-xs text-muted-foreground">Image or PDF · up to 5 MB</span>
                  </button>
                )}
                {errors.nidOrDocument ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {errors.nidOrDocument}
                  </p>
                ) : null}
              </div>

              <div className="flex items-start gap-2.5 rounded-[calc(var(--radius)-2px)] bg-secondary/60 px-4 py-3 text-xs text-muted-foreground">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <p className="text-pretty">
                  By applying you confirm the details are accurate. If approved, your business name and description become visible to buyers on
                  your listings. You can update them later from your profile.
                </p>
              </div>

              <Button type="submit" size="lg" disabled={submitting || uploading} className="w-full sm:w-auto">
                {submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Store aria-hidden="true" />}
                {submitting ? "Submitting application…" : rejected ? "Submit new application" : "Submit seller application"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <NextStepsCard />
      </div>
    </div>
  );
}

function NextStepsCard() {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" /> What happens next
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-4">
            {[
              { title: "Admin review", text: "An admin checks your business details and verification document." },
              { title: "Decision notification", text: "You receive an in-app notification with the result and any reviewer note." },
              { title: "Seller tools unlock", text: "Once approved, create listings from your seller dashboard. Each listing is reviewed before going live." },
            ].map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft font-display text-sm font-semibold text-primary">{index + 1}</span>
                <div>
                  <p className="text-sm font-semibold">{step.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground text-pretty">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BadgeCheck className="size-4 text-primary" aria-hidden="true" /> Tips for approval
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
          <p>· Be specific about the categories and condition of items you plan to sell.</p>
          <p>· Make sure your document is readable and matches your name or business.</p>
          <p>· Honest, detailed listings get approved faster and sell better.</p>
          <p className="pt-1">
            Questions?{" "}
            <Link href="/contact" className="font-semibold text-primary link-underline">Contact support</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
