"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Camera, Loader2, Mail, ShieldCheck, Store, UserRound } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/page-header";
import UserAvatar from "@/components/user-avatar";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { apiFetch, uploadFile } from "@/lib/api";
import { formatDate } from "@/lib/utils";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const EMPTY_FORM = { name: "", phone: "", address: "", image: "", businessName: "", businessDescription: "" };

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);
  const [initialized, setInitialized] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const isApprovedSeller = user?.role === "seller" && user?.sellerStatus === "approved";

  useEffect(() => {
    if (!user || initialized) return;
    setForm({
      name: user.name || "",
      phone: user.phone || "",
      address: user.address || "",
      image: user.profileImage || user.image || "",
      businessName: user.businessName || "",
      businessDescription: user.businessDescription || "",
    });
    setInitialized(true);
  }, [user, initialized]);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  async function handleImagePick(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      toast.error("Choose a JPG, PNG, WEBP or GIF image");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image must be 5 MB or smaller");
      return;
    }
    setUploading(true);
    try {
      const result = await uploadFile(file, "image");
      setForm((prev) => ({ ...prev, image: result.url }));
      toast.success("Photo uploaded", { description: "Save your profile to keep this photo." });
    } catch (error) {
      toast.error(error?.message || "Could not upload the image");
    } finally {
      setUploading(false);
    }
  }

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = "Name must be at least 2 characters";
    if (form.phone.trim() && !/^[0-9+\-\s()]{5,30}$/.test(form.phone.trim())) next.phone = "Enter a valid phone number";
    if (form.address.trim().length > 250) next.address = "Address is too long";
    if (form.image && !/^(https?:\/\/|\/uploads\/|\/)/i.test(form.image.trim())) next.image = "Enter a valid image URL or upload a photo";
    if (isApprovedSeller) {
      if (form.businessName.trim().length < 2) next.businessName = "Business name must be at least 2 characters";
      if (form.businessDescription.trim().length > 1000) next.businessDescription = "Description must be 1000 characters or fewer";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        image: form.image.trim(),
      };
      if (isApprovedSeller) {
        payload.businessName = form.businessName.trim();
        payload.businessDescription = form.businessDescription.trim();
      }
      const result = await apiFetch("/api/users/me", { method: "PATCH", body: payload });
      await refreshUser();
      toast.success(result.message || "Profile updated");
    } catch (error) {
      if (error?.errors?.length) {
        const mapped = {};
        for (const item of error.errors) mapped[item.field || "name"] = item.message;
        setErrors(mapped);
      }
      toast.error(error?.message || "Could not update your profile");
    } finally {
      setSaving(false);
    }
  }

  const previewUser = { name: form.name || user?.name, profileImage: form.image };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Profile & settings"
        description="Keep your contact details up to date. Your name, phone and address are used to prefill checkout."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Personal details</CardTitle>
              <CardDescription>This information is visible to sellers when you place an order.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col gap-4 rounded-[var(--radius)] border border-border bg-secondary/30 p-4 sm:flex-row sm:items-center">
                <UserAvatar user={previewUser} className="size-16 text-base" fallbackClassName="text-lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">Profile photo</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">JPG, PNG, WEBP or GIF up to 5 MB.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={handleImagePick} aria-label="Upload profile photo" />
                    <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                      {uploading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Camera aria-hidden="true" />}
                      {uploading ? "Uploading…" : "Upload photo"}
                    </Button>
                    {form.image ? (
                      <Button type="button" variant="ghost" size="sm" onClick={() => update("image", "")} disabled={uploading}>
                        Remove photo
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Full name" htmlFor="profile-name" error={errors.name} required>
                  <Input id="profile-name" value={form.name} onChange={(event) => update("name", event.target.value)} autoComplete="name" maxLength={60} aria-invalid={Boolean(errors.name)} />
                </Field>
                <Field label="Email address" htmlFor="profile-email" hint="Email is managed by your sign-in account and cannot be changed here.">
                  <Input id="profile-email" value={user?.email || ""} readOnly disabled className="opacity-70" />
                </Field>
                <Field label="Phone number" htmlFor="profile-phone" error={errors.phone} hint="Used to prefill checkout.">
                  <Input id="profile-phone" type="tel" value={form.phone} onChange={(event) => update("phone", event.target.value)} autoComplete="tel" placeholder="+880 1XXX XXXXXX" aria-invalid={Boolean(errors.phone)} />
                </Field>
                <Field label="Profile image URL" htmlFor="profile-image" error={errors.image} hint="Optional — or upload a photo above.">
                  <Input id="profile-image" value={form.image} onChange={(event) => update("image", event.target.value)} placeholder="https://…" aria-invalid={Boolean(errors.image)} />
                </Field>
                <Field label="Delivery address" htmlFor="profile-address" error={errors.address} hint="Street, area, city — used to prefill checkout." className="sm:col-span-2">
                  <Textarea id="profile-address" value={form.address} onChange={(event) => update("address", event.target.value)} rows={3} maxLength={250} placeholder="House 12, Road 5, Dhanmondi, Dhaka" aria-invalid={Boolean(errors.address)} />
                </Field>
              </div>
            </CardContent>
          </Card>

          {isApprovedSeller ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Store className="size-4 text-primary" aria-hidden="true" /> Seller business details
                </CardTitle>
                <CardDescription>Shown on your listings and seller card so buyers know who they are buying from.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-5">
                <Field label="Business or shop name" htmlFor="profile-business" error={errors.businessName} required>
                  <Input id="profile-business" value={form.businessName} onChange={(event) => update("businessName", event.target.value)} maxLength={80} aria-invalid={Boolean(errors.businessName)} />
                </Field>
                <Field label="Business description" htmlFor="profile-business-desc" error={errors.businessDescription} hint={`${form.businessDescription.trim().length}/1000 characters`}>
                  <Textarea id="profile-business-desc" value={form.businessDescription} onChange={(event) => update("businessDescription", event.target.value)} rows={4} maxLength={1000} aria-invalid={Boolean(errors.businessDescription)} />
                </Field>
              </CardContent>
            </Card>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button type="submit" size="lg" disabled={saving || uploading}>
              {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserRound className="size-4 text-primary" aria-hidden="true" /> Account overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Role</span>
                <Badge variant={user?.role === "admin" ? "default" : user?.role === "seller" ? "accent" : "secondary"}>
                  {user?.role === "admin" ? "Admin" : user?.role === "seller" ? "Seller" : "Buyer"}
                </Badge>
              </div>
              {user?.role === "seller" ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Seller status</span>
                  <Badge variant={user.sellerStatus === "approved" ? "success" : user.sellerStatus === "rejected" ? "danger" : "warning"}>
                    {user.sellerStatus === "approved" ? "Approved" : user.sellerStatus === "rejected" ? "Rejected" : "Pending review"}
                  </Badge>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Member since</span>
                <span className="font-medium">{formatDate(user?.createdAt)}</span>
              </div>
              <div className="flex items-start gap-2 rounded-[calc(var(--radius)-2px)] bg-secondary/50 p-3 text-xs text-muted-foreground">
                <Mail className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span className="break-all">{user?.email}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" aria-hidden="true" /> Account safety
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
              <p className="flex items-start gap-2">
                <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                Bechedaw staff never ask for your password or card details in messages.
              </p>
              <p className="flex items-start gap-2">
                <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                Payments are handled on Stripe&apos;s secure page — card numbers never reach our servers.
              </p>
              {user?.role === "user" ? (
                <p className="pt-1">
                  Want to start selling?{" "}
                  <Link href="/dashboard/user/become-seller" className="font-semibold text-primary link-underline">
                    Apply for a seller account
                  </Link>
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
