import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Access denied",
};

export default function UnauthorizedPage() {
  return (
    <div className="shell flex min-h-[60vh] items-center justify-center py-16">
      <div className="surface mx-auto flex max-w-lg flex-col items-center gap-4 px-6 py-12 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-destructive/12 text-destructive">
          <ShieldAlert className="size-6" aria-hidden="true" />
        </span>
        <p className="eyebrow">403 · Access denied</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">You don&apos;t have permission to view this page</h1>
        <p className="text-sm text-muted-foreground text-pretty">
          This area belongs to a different account role. If you think this is a mistake, sign in with the right account or contact support.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link href="/dashboard">Go to my dashboard</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
