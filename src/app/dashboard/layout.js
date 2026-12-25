import DashboardShell from "@/components/dashboard/dashboard-shell";

export const metadata = {
  title: {
    default: "Dashboard",
    template: "%s · Bechedaw Dashboard",
  },
  description: "Manage your Bechedaw orders, listings, applications and account.",
};

export default function DashboardLayout({ children }) {
  return <DashboardShell>{children}</DashboardShell>;
}
