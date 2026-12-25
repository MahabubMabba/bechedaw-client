"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BadgeCheck, Eye, EyeOff, LogIn, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { clearTokenCache } from "@/lib/api";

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

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = safeRedirect(searchParams.get("redirect"));
  const registered = searchParams.get("registered") === "1";

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
    if (formError) setFormError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const next = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Enter a valid email address";
    if (!form.password) next.password = "Enter your password";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    setFormError("");
    try {
      clearTokenCache();
      const { error } = await authClient.signIn.email({
        email: form.email.trim().toLowerCase(),
        password: form.password,
        rememberMe: true,
      });
      if (error) {
        setFormError(error.message || "Invalid email or password.");
        setSubmitting(false);
        return;
      }
      toast.success("Welcome back!");
      router.replace(redirectTo);
      router.refresh();
    } catch (requestError) {
      setFormError(requestError?.message || "Could not sign in right now. Please try again.");
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    setFormError("");
    try {
      const { error } = await authClient.signIn.social({ provider: "google", callbackURL: redirectTo });
      if (error) {
        setFormError(error.message || "Google sign-in could not be started.");
        setGoogleLoading(false);
      }
    } catch (requestError) {
      setFormError(requestError?.message || "Google sign-in could not be started.");
      setGoogleLoading(false);
    }
  }

  const registerHref = redirectTo !== "/dashboard" ? `/register?redirect=${encodeURIComponent(redirectTo)}` : "/register";

  return (
    <div className="w-full max-w-5xl overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-[var(--shadow-lift)]">
      <div className="grid lg:grid-cols-[0.95fr_1.05fr]">
        {/* Brand panel */}
        <aside className="relative hidden overflow-hidden bg-[var(--brand-ink)] p-10 text-[var(--brand-ink-foreground)] lg:flex lg:flex-col lg:justify-between">
          <div aria-hidden="true" className="grain pointer-events-none absolute inset-0 opacity-30" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-accent/25 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-2.5">
              <LogoMark />
              <span className="font-display text-xl font-semibold text-white">Bechedaw<span className="text-sm font-semibold text-white/60">.com</span></span>
            </div>
            <h2 className="mt-12 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white">
              Good things deserve a <em className="font-light italic text-[#c3d0bb]">second owner.</em>
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--brand-ink-muted)] text-pretty">
              Sign in to manage orders, save favourites, track your seller dashboard or keep an eye on the listings you love.
            </p>
          </div>
          <ul className="relative mt-10 space-y-3.5 text-sm text-white/90">
            <li className="flex items-center gap-3">
              <BadgeCheck className="size-4.5 shrink-0 text-[#b9c7b0]" aria-hidden="true" /> Admin-reviewed sellers and listings
            </li>
            <li className="flex items-center gap-3">
              <ShieldCheck className="size-4.5 shrink-0 text-[#b9c7b0]" aria-hidden="true" /> Stripe-protected checkout
            </li>
            <li className="flex items-center gap-3">
              <Sparkles className="size-4.5 shrink-0 text-[#b9c7b0]" aria-hidden="true" /> AI assistant that only suggests live listings
            </li>
          </ul>
        </aside>

        {/* Form */}
        <div className="p-6 sm:p-10">
          <p className="eyebrow">Welcome back</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Sign in to Bechedaw</h1>
          <p className="mt-2 text-sm text-muted-foreground">Use the email and password you registered with.</p>

          {registered ? (
            <div role="status" className="mt-5 rounded-[calc(var(--radius)-2px)] border border-success/30 bg-success-soft px-4 py-3 text-sm font-medium text-success">
              Account created. Sign in to continue.
            </div>
          ) : null}

          {formError ? (
            <div role="alert" className="mt-5 rounded-[calc(var(--radius)-2px)] border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
              {formError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <Field label="Email address" htmlFor="login-email" error={errors.email} required>
              <Input
                id="login-email"
                type="email"
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
              />
            </Field>

            <Field label="Password" htmlFor="login-password" error={errors.password} required>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(event) => update("password", event.target.value)}
                  placeholder="Your password"
                  autoComplete="current-password"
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

            <Button type="submit" size="lg" disabled={submitting} className="w-full">
              {submitting ? "Signing in…" : "Sign in"}
              {!submitting ? <LogIn aria-hidden="true" /> : null}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
            <span className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">or continue with</span>
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
          </div>

          <Button type="button" variant="outline" size="lg" className="w-full" onClick={handleGoogle} disabled={googleLoading}>
            <GoogleIcon />
            {googleLoading ? "Opening Google…" : "Continue with Google"}
          </Button>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            New to Bechedaw?{" "}
            <Link href={registerHref} className="font-semibold text-primary link-underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="h-[32rem] w-full max-w-5xl animate-pulse rounded-[1.75rem] border border-border bg-card" />}>
      <LoginContent />
    </Suspense>
  );
}
