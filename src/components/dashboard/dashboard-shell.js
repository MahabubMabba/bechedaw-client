"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, LogOut, Menu, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Logo, LogoMark } from "@/components/layout/logo";
import ThemeToggle from "@/components/layout/theme-toggle";
import UserAvatar from "@/components/user-avatar";
import NotificationBell from "@/components/dashboard/notification-bell";
import { getActiveNavItem, getNavSections, isPathAllowed, navMatches, roleLabel } from "@/components/dashboard/nav-config";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/card";
import { cn, dashboardPathForRole } from "@/lib/utils";

function FullScreenLoader({ label = "Loading your dashboard…" }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-4 text-center">
      <Logo />
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner className="size-4 text-primary" label={label} />
        {label}
      </div>
    </div>
  );
}

function NavList({ sections, pathname, activeHref, onNavigate }) {
  return (
    <nav aria-label="Dashboard" className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
      {sections.map((section) => (
        <div key={section.title}>
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{section.title}</p>
          <ul className="space-y-1">
            {section.items.map((item) => {
              const active = item.href === activeHref;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
                        : "text-foreground/80 hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    <item.icon
                      className={cn("size-[18px] shrink-0", active ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground")}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserSummary({ user }) {
  return (
    <div className="flex items-center gap-3 rounded-[var(--radius)] border border-border bg-background/70 p-3">
      <UserAvatar user={user} className="size-10" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{user.businessName || user.name}</p>
        <p className="truncate text-xs text-muted-foreground">{roleLabel(user)}</p>
      </div>
    </div>
  );
}

export default function DashboardShell({ children }) {
  const pathname = usePathname() || "/dashboard";
  const router = useRouter();
  const { user, isAuthenticated, isPending, isFresh, signOut } = useAuth();
  const [graceExpired, setGraceExpired] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // If /api/users/me is slow or unreachable, fall back to the session user after a short grace period.
  useEffect(() => {
    if (!isAuthenticated || isFresh) {
      setGraceExpired(false);
      return undefined;
    }
    if (isPending) return undefined;
    const timer = setTimeout(() => setGraceExpired(true), 4000);
    return () => clearTimeout(timer);
  }, [isPending, isAuthenticated, isFresh]);

  useEffect(() => {
    if (isPending) return;
    if (!isAuthenticated) {
      const target = pathname && pathname !== "/dashboard" ? `?redirect=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${target}`);
    }
  }, [isPending, isAuthenticated, pathname, router]);

  const waitingForUser = isAuthenticated && !isFresh && !graceExpired;
  const ready = !isPending && isAuthenticated && !waitingForUser && Boolean(user);
  const isRoot = pathname === "/dashboard" || pathname === "/dashboard/";
  const allowed = ready && isPathAllowed(pathname, user);

  useEffect(() => {
    if (!ready) return;
    if (isRoot) {
      router.replace(dashboardPathForRole(user));
      return;
    }
    if (!isPathAllowed(pathname, user)) {
      router.replace("/unauthorized");
    }
  }, [ready, isRoot, pathname, user, router]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const sections = useMemo(() => getNavSections(user), [user]);
  const activeItem = useMemo(() => getActiveNavItem(pathname, user), [pathname, user]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      toast.success("Signed out", { description: "See you again soon." });
      router.replace("/");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Please try again.");
      setSigningOut(false);
    }
  }

  if (!ready || isRoot || !allowed) {
    return <FullScreenLoader label={!isAuthenticated || isPending ? "Checking your session…" : "Opening your dashboard…"} />;
  }

  const homeHref = dashboardPathForRole(user);

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to dashboard content
      </a>

      {/* ------------------------------ Desktop sidebar ----------------------------- */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 items-center border-b border-border px-5">
          <Logo />
        </div>
        <div className="px-4 pt-4">
          <UserSummary user={user} />
        </div>
        <NavList sections={sections} pathname={pathname} activeHref={activeItem?.href} />

        <div className="space-y-2 border-t border-border p-4">
          <Button asChild variant="outline" className="w-full justify-between">
            <Link href="/">
              Back to marketplace
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </Button>
          <Button variant="ghost" className="w-full justify-start text-muted-foreground" onClick={handleSignOut} disabled={signingOut}>
            <LogOut aria-hidden="true" />
            {signingOut ? "Signing out…" : "Sign out"}
          </Button>
        </div>
      </aside>

      {/* -------------------------------- Main column ------------------------------- */}
      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-border bg-[var(--header)] backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open dashboard menu"
                className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
              >
                <Menu className="size-[18px]" aria-hidden="true" />
              </button>
              <Link href={homeHref} className="flex items-center gap-2 lg:hidden" aria-label="Bechedaw dashboard home">
                <LogoMark className="size-8 rounded-[10px]" />
              </Link>
              <div className="hidden min-w-0 lg:block">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {user.role === "admin" ? "Admin dashboard" : user.role === "seller" && user.sellerStatus === "approved" ? "Seller dashboard" : "Dashboard"}
                </p>
                <p className="truncate font-display text-lg font-semibold leading-tight text-foreground">{activeItem?.label || "Overview"}</p>
              </div>
              <p className="truncate font-display text-base font-semibold text-foreground lg:hidden">{activeItem?.label || "Dashboard"}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <ThemeToggle />
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Account menu"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full p-0.5 transition-shadow hover:ring-2 hover:ring-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <UserAvatar user={user} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel className="space-y-1">
                    <span className="block truncate text-sm font-semibold text-foreground">{user.name}</span>
                    <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
                    <Badge variant={user.role === "admin" ? "default" : user.role === "seller" ? "accent" : "secondary"} className="mt-1">
                      {user.role === "admin" ? <ShieldCheck aria-hidden="true" /> : null}
                      {roleLabel(user)}
                    </Badge>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href={homeHref}>Dashboard home</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/profile">Profile &amp; settings</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/notifications">Notifications</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/">Back to marketplace</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={(event) => {
                      event.preventDefault();
                      if (!signingOut) handleSignOut();
                    }}
                    className="text-destructive focus:bg-destructive/10 focus:text-destructive [&_svg]:text-destructive"
                  >
                    <LogOut aria-hidden="true" />
                    {signingOut ? "Signing out…" : "Sign out"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main id="dashboard-main" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>

      {/* -------------------------------- Mobile drawer ------------------------------ */}
      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogContent
          className="left-0 top-0 flex h-full w-[19rem] max-w-[86vw] translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none rounded-r-[1.5rem] border-y-0 border-l-0 p-0 data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left"
          aria-describedby={undefined}
        >
          <DialogTitle className="sr-only">Dashboard navigation</DialogTitle>
          <div className="flex h-16 shrink-0 items-center border-b border-border px-5">
            <Logo />
          </div>
          <div className="shrink-0 px-4 pt-4">
            <UserSummary user={user} />
          </div>
          <NavList sections={sections} pathname={pathname} activeHref={activeItem?.href} onNavigate={() => setMobileOpen(false)} />
          <div className="space-y-2 border-t border-border p-4">
            <Button asChild variant="outline" className="w-full justify-between">
              <Link href="/" onClick={() => setMobileOpen(false)}>
                Back to marketplace
                <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
            <Button variant="ghost" className="w-full justify-start text-muted-foreground" onClick={handleSignOut} disabled={signingOut}>
              <LogOut aria-hidden="true" />
              {signingOut ? "Signing out…" : "Sign out"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export { navMatches };
