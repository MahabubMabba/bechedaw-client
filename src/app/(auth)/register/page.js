"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Eye, EyeOff, ShoppingBag, Store, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { PASSWORD_HINT, PASSWORD_REGEX } from "@/lib/constants";
import { cn } from "@/lib/utils";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.09A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.63H1.26A12 12 0 0 0 0 12c0 1.94.47 3.77 1.26 5.37l4.01-3.09Z" />
      <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.63l4.01 3.09C6.22 6.86 8.87 4.75 12 4.75Z" />
    </svg>
  );
}

function safeRedirect(value) {
  if (!value || typeof value !== "string") return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}

const INITIAL = {
  accountType: "buyer",
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  businessName: "",
  businessDescription: "",
  agree: false,
};

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = safeRedirect(searchParams.get("redirect"));
  const initialType = searchParams.get("type") === "seller" ? "seller" : "buyer";

  const [form, setForm] = useState({ ...INITIAL, accountType: initialType });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const isSeller = form.accountType === "seller";

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
    if (formError) setFormError("");
  }

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = "Name must be at least 2 characters";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Enter a valid email address";
    if (!PASSWORD_REGEX.test(form.password)) next.password = "Use at least 6 characters with uppercase and lowercase letters";
    if (form.confirmPassword !== form.password) next.confirmPassword = "Passwords do not match";
    if (isSeller) {
      if (form.businessName.trim().length < 2) next.businessName = "Business or shop name must be at least 2 characters";
      if (form.businessDescription.trim().length < 20) next.businessDescription = "Tell us a little more about what you sell (at least 20 characters)";
    }
    if (!form.agree) next.agree = "Please accept the Terms & Conditions to continue";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setFormError("");
    try {
      const response = await fetch("/api/auth/sign-up/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          accountType: form.accountType,
          ...(isSeller ? { businessName: form.businessName.trim(), businessDescription: form.businessDescription.trim() } : {}),
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFormError(payload.message || "We could not create your account. Please check your details and try again.");
        setSubmitting(false);
        return;
      }
      toast.success(isSeller ? "Seller application submitted" : "Welcome to Bechedaw!", {
        description: isSeller ? "An admin will review your application shortly." : "Your buyer account is ready.",
      });
      router.replace(redirectTo === "/dashboard" ? "/dashboard" : redirectTo);
      router.refresh();
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    setFormError("");
    try {
      const { error } = await authClient.signIn.social({ provider: "google", callbackURL: redirectTo });
      if (error) {
        setFormError(error.message || "Google sign-up could not be started.");
        setGoogleLoading(false);
      }
    } catch (requestError) {
      setFormError(requestError?.message || "Google sign-up could not be started.");
      setGoogleLoading(false);
    }
  }

  const loginHref = redirectTo !== "/dashboard" ? `/login?redirect=${encodeURIComponent(redirectTo)}` : "/login";

  return (
    <div className="w-full max-w-2xl overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-[var(--shadow-lift)]">
      <div className="border-b border-border bg-card px-6 pb-6 pt-8 text-center sm:px-10">
        <div className="mx-auto flex w-fit items-center gap-2.5">
          <LogoMark />
          <span className="font-display text-xl font-semibold">Bechedaw<span className="text-sm font-semibold text-muted-foreground">.com</span></span>
        </div>
        <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Create your account</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground text-pretty">
          Join as a buyer to shop right away, or apply as a seller — an admin reviews every seller application.
        </p>
      </div>

      <div className="p-6 sm:p-10">
        {/* Account type */}
        <fieldset>
          <legend className="text-sm font-medium">I want to…</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Account type">
            {[
              { value: "buyer", icon: ShoppingBag, title: "Buy on Bechedaw", text: "Browse, save favourites, pay securely and leave reviews." },
              { value: "seller", icon: Store, title: "Sell on Bechedaw", text: "Apply for a seller account. Admin approval is required." },
            ].map((option) => {
              const active = form.accountType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => update("accountType", option.value)}
                  className={cn(
                    "relative flex cursor-pointer items-start gap-3 rounded-[var(--radius)] border p-4 text-left transition-all",
                    active ? "border-accent bg-accent-soft/70 ring-2 ring-accent/25" : "border-border bg-background hover:border-accent/50"
                  )}
                >
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", active ? "bg-accent text-white" : "bg-secondary text-muted-foreground")}>
                    <option.icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-foreground">{option.title}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground text-pretty">{option.text}</span>
                  </span>
                  {active ? (
                    <span className="absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-accent text-white">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </fieldset>

        {formError ? (
          <div role="alert" className="mt-6 rounded-[calc(var(--radius)-2px)] border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
            {formError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" htmlFor="reg-name" error={errors.name} required>
              <Input
                id="reg-name"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder="Ayesha Rahman"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
              />
            </Field>
            <Field label="Email address" htmlFor="reg-email" error={errors.email} required>
              <Input
                id="reg-email"
                type="email"
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
              />
            </Field>
            <Field label="Password" htmlFor="reg-password" error={errors.password} hint={PASSWORD_HINT} required>
              <div className="relative">
                <Input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(event) => update("password", event.target.value)}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  className="pr-11"
                  aria-invalid={Boolean(errors.password)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 inline-flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                </button>
              </div>
            </Field>
            <Field label="Confirm password" htmlFor="reg-confirm" error={errors.confirmPassword} required>
              <Input
                id="reg-confirm"
                type={showPassword ? "text" : "password"}
                value={form.confirmPassword}
                onChange={(event) => update("confirmPassword", event.target.value)}
                placeholder="Repeat your password"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.confirmPassword)}
              />
            </Field>
          </div>

          {isSeller ? (
            <div className="space-y-5 rounded-[var(--radius)] border border-accent/35 bg-accent-soft/40 p-4 sm:p-5">
              <div>
                <h2 className="font-display text-lg font-semibold">Your seller application</h2>
                <p className="mt-1 text-xs text-muted-foreground text-pretty">
                  An admin reviews these details before seller tools unlock. You can add a verification document later from your dashboard if it is requested.
                </p>
              </div>
              <Field label="Business or shop name" htmlFor="reg-business" error={errors.businessName} required>
                <Input
                  id="reg-business"
                  value={form.businessName}
                  onChange={(event) => update("businessName", event.target.value)}
                  placeholder="e.g. Dhaka Vintage Optics"
                  maxLength={80}
                  aria-invalid={Boolean(errors.businessName)}
                />
              </Field>
              <Field
                label="What will you sell?"
                htmlFor="reg-business-desc"
                error={errors.businessDescription}
                hint={`${form.businessDescription.trim().length}/1000 · at least 20 characters`}
                required
              >
                <Textarea
                  id="reg-business-desc"
                  value={form.businessDescription}
                  onChange={(event) => update("businessDescription", event.target.value)}
                  placeholder="Describe the kinds of pre-owned items you plan to list, where you source them, and how you handle delivery."
                  rows={4}
                  maxLength={1000}
                  aria-invalid={Boolean(errors.businessDescription)}
                />
              </Field>
            </div>
          ) : null}

          <div>
            <label className="flex cursor-pointer items-start gap-3 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={form.agree}
                onChange={(event) => update("agree", event.target.checked)}
                className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[var(--accent)]"
                aria-invalid={Boolean(errors.agree)}
              />
              <span>
                I agree to the{" "}
                <Link href="/terms" target="_blank" className="font-semibold text-primary link-underline">Terms &amp; Conditions</Link>{" "}
                and understand that listings and seller applications are reviewed by admins.
              </span>
            </label>
            {errors.agree ? <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">{errors.agree}</p> : null}
          </div>

          <Button type="submit" size="lg" disabled={submitting} className="w-full">
            {submitting ? "Creating your account…" : isSeller ? "Submit seller application" : "Create buyer account"}
            {!submitting ? <UserPlus aria-hidden="true" /> : null}
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <span className="h-px flex-1 bg-border" aria-hidden="true" />
          <span className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">or sign up with</span>
          <span className="h-px flex-1 bg-border" aria-hidden="true" />
        </div>

        <Button type="button" variant="outline" size="lg" className="w-full" onClick={handleGoogle} disabled={googleLoading}>
          <GoogleIcon />
          {googleLoading ? "Opening Google…" : "Continue with Google"}
        </Button>
        <p className="mt-2 text-center text-xs text-muted-foreground">Google accounts start as buyers — you can apply to sell from your dashboard.</p>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href={loginHref} className="font-semibold text-primary link-underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="h-[36rem] w-full max-w-2xl animate-pulse rounded-[1.75rem] border border-border bg-card" />}>
      <RegisterContent />
    </Suspense>
  );
}
