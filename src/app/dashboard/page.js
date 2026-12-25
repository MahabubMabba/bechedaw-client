import { Spinner } from "@/components/ui/card";

// The dashboard shell redirects /dashboard to the signed-in user's role home.
export default function DashboardIndexPage() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner className="size-6 text-primary" label="Opening your dashboard" />
    </div>
  );
}
