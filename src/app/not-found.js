import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";

export const metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-16 text-center">
      <div aria-hidden="true" className="grain pointer-events-none absolute inset-0 opacity-50" />
      <div className="relative flex flex-col items-center">
        <Logo />
        <p className="mt-12 font-display text-7xl font-semibold tracking-tight text-primary sm:text-8xl">404</p>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl">This page has moved on</h1>
        <p className="mt-3 max-w-md text-sm text-muted-foreground text-pretty">
          The page you were looking for doesn&apos;t exist, was sold, or never made it past review. Let&apos;s get you back to something good.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/">Back to home</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/listings">
              <Compass aria-hidden="true" /> Browse listings
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
