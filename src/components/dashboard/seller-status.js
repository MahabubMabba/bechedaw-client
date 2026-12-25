"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, FileText, Info, Loader2, RefreshCw, ShieldCheck, Store, Upload, XCircle } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, ErrorState, Skeleton } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { apiFetch, uploadFile } from "@/lib/api";
import { formatDateTime, onImageError, resolveImage } from "@/lib/utils";

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const DOCUMENT_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];

function isImageUrl(url = "") {
  return /\.(jpe?g|png|webp|gif)(\?.*)?$/i.test(url);
}

function useMyApplication() {
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch("/api/seller-applications/me");
      setApplication(result.application);
    } catch (requestError) {
      setError(requestError?.message || "Could not load your application.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { application, setApplication, loading, error, reload: load };
}

function ApplicationSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-9 w-64" />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Skeleton className="h-96 w-full rounded-[var(--radius)]" />
        <Skeleton className="h-72 w-full rounded-[var(--radius)]" />
      </div>
    </div>
  );
}

/** Shown to seller accounts whose signup application is still waiting for an admin decision. */
export function SellerPendingView() {
  const { refreshUser, isFresh } = useAuth();
  const { application, loading, error, reload } = useMyApplication();
  const [refreshing, setRefreshing] = useState(false);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await refreshUser();
      await reload();
      toast.success("Status refreshed");
    } catch {
      toast.error("Could not refresh your status right now");
    } finally {
      setRefreshing(false);
    }
  }

  if (loading) return <ApplicationSkeleton />;
  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Seller" title="Application status" />
        <ErrorState title="Could not load your application" message={error} onRetry={reload} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Seller"
        title="Application status"
        description="Seller tools unlock as soon as an admin approves your application."
        actions={
          <Button variant="outline" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw className={refreshing ? "animate-spin" : ""} aria-hidden="true" />
            {refreshing ? "Refreshing…" : "Refresh status"}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
        <Card className="border-warning/40">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-warning-soft text-warning">
              <Clock className="size-8" aria-hidden="true" />
            </span>
            <p className="eyebrow">Pending review</p>
            <h2 className="font-display text-3xl font-semibold tracking-tight">Your seller application is being reviewed</h2>
            <p className="max-w-lg text-sm text-muted-foreground text-pretty">
              An admin will check the business details you submitted with your seller signup. You&apos;ll get an in-app notification as soon as
              there&apos;s a decision. Until then, you can still shop and track orders as a buyer.
            </p>

            {application ? (
              <dl className="mt-2 grid w-full max-w-xl gap-3 rounded-[var(--radius)] border border-border bg-background/60 p-4 text-left text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Business name</dt>
                  <dd className="mt-1 font-semibold">{application.businessName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Submitted</dt>
                  <dd className="mt-1 font-semibold">{formatDateTime(application.createdAt)}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">What you plan to sell</dt>
                  <dd className="mt-1 text-muted-foreground text-pretty">{application.businessDescription}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Verification document</dt>
                  <dd className="mt-1 text-sm text-muted-foreground">
                    {application.nidOrDocument ? (
                      <a href={application.nidOrDocument} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-primary link-underline">
                        <FileText className="size-4" aria-hidden="true" /> View submitted document
                      </a>
                    ) : (
                      "No document was uploaded at signup. The admin may ask for one before deciding."
                    )}
                  </dd>
                </div>
              </dl>
            ) : null}

            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link href="/listings">Browse listings</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/dashboard/user/orders">My orders</Link>
              </Button>
            </div>
            {!isFresh ? (
              <p className="text-xs text-muted-foreground">Just got approved? Press “Refresh status” to reload your account.</p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" /> What happens next
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-4">
              {[
                { title: "Admin review", text: "Your business details are checked by an admin." },
                { title: "Decision notification", text: "You receive a notification with the result and any reviewer note." },
                { title: "Start listing", text: "Once approved, the seller dashboard unlocks and you can create your first listing." },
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
      </div>
    </div>
  );
}

/** Shown to rejected seller signups: explains the decision and lets them submit an updated application. */
export function SellerRejectedView() {
  const { refreshUser } = useAuth();
  const { application, setApplication, loading, error, reload } = useMyApplication();
  const [form, setForm] = useState({ businessName: "", businessDescription: "", nidOrDocument: "" });
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);
  const [uploadedName, setUploadedName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!application) return;
    setForm({
      businessName: application.businessName || "",
      businessDescription: application.businessDescription || "",
      nidOrDocument: "",
    });
    // Only prefill once when the latest application arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [application?.id]);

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
    } catch (uploadError) {
      toast.error(uploadError?.message || "Could not upload the document");
    } finally {
      setUploading(false);
    }
  }

  function validate() {
    const next = {};
    if (form.businessName.trim().length < 2) next.businessName = "Business or shop name must be at least 2 characters";
    if (form.businessDescription.trim().length < 20) next.businessDescription = "Tell us a little more about what you sell (at least 20 characters)";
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
      setApplication(result.application);
      toast.success("New application submitted", { description: "An admin will review it shortly." });
      await refreshUser();
    } catch (submitError) {
      if (submitError?.errors?.length) {
        const mapped = {};
        for (const item of submitError.errors) mapped[item.field || "businessName"] = item.message;
        setErrors(mapped);
      }
      toast.error(submitError?.message || "Could not submit your application");
      if (submitError?.status === 409) reload();
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <ApplicationSkeleton />;
  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Seller" title="Application status" />
        <ErrorState title="Could not load your application" message={error} onRetry={reload} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Seller"
        title="Update and re-apply"
        description="Your seller signup was not approved. Update your details and upload a verification document to apply again."
      />

      <div role="alert" className="surface flex flex-col gap-3 border-destructive/35 bg-destructive/[0.06] p-4 sm:flex-row sm:items-start">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-destructive/12 text-destructive">
          <XCircle className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-lg font-semibold">Your application was not approved</p>
          {application?.reviewNote ? (
            <p className="mt-1 text-sm text-foreground/85 text-pretty">
              <span className="font-semibold">Reviewer note:</span> {application.reviewNote}
            </p>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">No reviewer note was left. Make sure your details are complete and your document is readable.</p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            {application?.reviewedAt ? `Reviewed ${formatDateTime(application.reviewedAt)} · ` : ""}You can submit one new application below.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="size-5 text-primary" aria-hidden="true" /> New seller application
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <Field label="Business or shop name" htmlFor="reapply-business" error={errors.businessName} hint={`${form.businessName.trim().length}/80 characters`} required>
                <Input
                  id="reapply-business"
                  value={form.businessName}
                  onChange={(event) => update("businessName", event.target.value)}
                  maxLength={80}
                  aria-invalid={Boolean(errors.businessName)}
                />
              </Field>

              <Field
                label="What will you sell?"
                htmlFor="reapply-description"
                error={errors.businessDescription}
                hint={`${form.businessDescription.trim().length}/1000 characters · at least 20`}
                required
              >
                <Textarea
                  id="reapply-description"
                  value={form.businessDescription}
                  onChange={(event) => update("businessDescription", event.target.value)}
                  rows={5}
                  maxLength={1000}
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
                <p className="text-pretty">Submitting a new application puts your account back into the review queue. You&apos;ll be notified of the decision.</p>
              </div>

              <Button type="submit" size="lg" disabled={submitting || uploading} className="w-full sm:w-auto">
                {submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Store aria-hidden="true" />}
                {submitting ? "Submitting application…" : "Submit new application"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" /> Tips for approval
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
            <p>· Be specific about the categories and condition of items you plan to sell.</p>
            <p>· Upload a clear, readable ID or business document that matches your name.</p>
            <p>· Make sure your business name and description are consistent.</p>
            <p className="pt-1">
              Questions?{" "}
              <Link href="/contact" className="font-semibold text-primary link-underline">Contact support</Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
