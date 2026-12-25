import Link from "next/link";
import { Logo } from "@/components/layout/logo";

export const metadata = {
  title: "Sign in",
};

export default function AuthLayout({ children }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div aria-hidden="true" className="grain pointer-events-none absolute inset-0 opacity-50" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 size-[28rem] rounded-full bg-accent/15 blur-3xl" />
      <header className="relative z-10">
        <div className="shell flex h-20 items-center justify-between">
          <Logo />
          <Link href="/" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            ← Back to marketplace
          </Link>
        </div>
      </header>
      <main id="main-content" className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        {children}
      </main>
      <footer className="relative z-10 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Bechedaw.com · Buy and sell with confidence
      </footer>
    </div>
  );
}
