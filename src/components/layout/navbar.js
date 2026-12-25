"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/layout/logo";
import ThemeToggle from "@/components/layout/theme-toggle";
import UserAvatar from "@/components/user-avatar";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn, dashboardPathForRole } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/listings", label: "Browse Listings" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function isActive(pathname, href) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SearchForm({ className, onDone, autoFocus = false }) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function submit(event) {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/listings");
    onDone?.();
  }

  return (
    <form role="search" onSubmit={submit} className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search listings…"
        aria-label="Search listings"
        autoFocus={autoFocus}
        className="h-10 w-full rounded-full border border-border bg-card pl-10 pr-4 text-sm text-foreground shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
      />
    </form>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isPending, isAuthenticated, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const role = user?.role || "user";
  const approvedSeller = role === "seller" && user?.sellerStatus === "approved";
  const dashboardHref = dashboardPathForRole(user);
  const roleLabel = role === "admin" ? "Admin" : role === "seller" ? (approvedSeller ? "Seller" : "Seller applicant") : "Buyer";

  async function handleSignOut() {
    setMobileOpen(false);
    await signOut();
    toast.success("You have been signed out");
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-[var(--header)] backdrop-blur-md">
      <div className="shell flex h-[4.25rem] items-center gap-4">
        <Logo />

        <nav aria-label="Primary" className="ml-2 hidden items-center gap-0.5 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(pathname, link.href) ? "page" : undefined}
              className={cn(
                "rounded-full px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary hover:text-foreground",
                isActive(pathname, link.href) ? "bg-secondary/70 text-foreground" : "text-muted-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <SearchForm className="hidden w-56 xl:block" />
          <Link
            href="/search"
            aria-label="Search listings"
            className="hidden size-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-secondary lg:inline-flex xl:hidden"
          >
            <Search className="size-[18px]" aria-hidden="true" />
          </Link>

          <ThemeToggle />

          {isPending ? (
            <div className="hidden h-10 w-24 animate-pulse rounded-full bg-muted sm:block" aria-hidden="true" />
          ) : isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Open account menu"
                  className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-card p-1 pr-1 transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:pr-3"
                >
                  <UserAvatar user={user} className="size-8 border-0" />
                  <span className="hidden max-w-28 truncate text-sm font-semibold sm:inline">{user.name?.split(" ")[0] || "Account"}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-64">
                <DropdownMenuLabel className="space-y-1 py-2.5">
                  <span className="block truncate text-sm font-semibold text-foreground">{user.name}</span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
                  <Badge variant="accent" className="mt-1">{roleLabel}</Badge>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={dashboardHref}>
                    <LayoutDashboard aria-hidden="true" />
                    Dashboard
                  </Link>
                </DropdownMenuItem>
                {approvedSeller ? (
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/seller/listings">
                      <Store aria-hidden="true" />
                      My Listings
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                {role !== "admin" ? (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/user/orders">
                        <Package aria-hidden="true" />
                        My Orders
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/user/wishlist">
                        <Heart aria-hidden="true" />
                        Wishlist
                      </Link>
                    </DropdownMenuItem>
                  </>
                ) : null}
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/notifications">
                    <Bell aria-hidden="true" />
                    Notifications
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/profile">
                    <Settings aria-hidden="true" />
                    Profile Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={handleSignOut} className="text-destructive focus:text-destructive [&_svg]:text-destructive">
                  <LogOut aria-hidden="true" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button asChild variant="ghost" size="sm" className="h-10 px-4">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild size="sm" className="h-10 px-4">
                <Link href="/register">Get started</Link>
              </Button>
            </div>
          )}

          <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
            <DialogTrigger asChild>
              <button
                type="button"
                aria-label="Open navigation menu"
                className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-secondary lg:hidden"
              >
                <Menu className="size-[18px]" aria-hidden="true" />
              </button>
            </DialogTrigger>
            <DialogContent className="left-0 top-0 h-dvh max-h-dvh w-[88vw] max-w-sm translate-x-0 translate-y-0 content-start gap-5 rounded-none rounded-r-[1.25rem] border-y-0 border-l-0 p-6">
              <DialogTitle className="sr-only">Navigation menu</DialogTitle>
              <div className="flex items-center justify-between">
                <DialogClose asChild>
                  <Logo />
                </DialogClose>
              </div>

              <SearchForm onDone={() => setMobileOpen(false)} />

              <nav aria-label="Mobile" className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <DialogClose asChild key={link.href}>
                    <Link
                      href={link.href}
                      className={cn(
                        "rounded-[calc(var(--radius)-4px)] px-3.5 py-2.5 text-base font-medium transition-colors hover:bg-secondary",
                        isActive(pathname, link.href) ? "bg-secondary text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {link.label}
                    </Link>
                  </DialogClose>
                ))}
              </nav>

              <div className="mt-auto space-y-2 border-t border-border pt-5">
                {isAuthenticated && user ? (
                  <>
                    <div className="mb-3 flex items-center gap-3">
                      <UserAvatar user={user} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <Button asChild variant="outline" className="w-full justify-start">
                      <Link href={dashboardHref} onClick={() => setMobileOpen(false)}>
                        <LayoutDashboard aria-hidden="true" />
                        Dashboard
                      </Link>
                    </Button>
                    {approvedSeller ? (
                      <Button asChild variant="outline" className="w-full justify-start">
                        <Link href="/dashboard/seller/listings" onClick={() => setMobileOpen(false)}>
                          <Store aria-hidden="true" />
                          My Listings
                        </Link>
                      </Button>
                    ) : null}
                    <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive" onClick={handleSignOut}>
                      <LogOut aria-hidden="true" />
                      Logout
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild variant="outline" className="w-full">
                      <Link href="/login" onClick={() => setMobileOpen(false)}>
                        Sign in
                      </Link>
                    </Button>
                    <Button asChild className="w-full">
                      <Link href="/register" onClick={() => setMobileOpen(false)}>
                        Create an account
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
