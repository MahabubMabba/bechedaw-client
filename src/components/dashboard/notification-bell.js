"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function NotificationBell() {
  const [count, setCount] = useState(0);

  const load = useCallback(() => {
    apiFetch("/api/notifications/unread-count")
      .then((data) => setCount(data.count || 0))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const handleRefresh = () => load();
    window.addEventListener("bechedaw:notifications-refresh", handleRefresh);
    const interval = setInterval(load, 60_000);
    return () => {
      window.removeEventListener("bechedaw:notifications-refresh", handleRefresh);
      clearInterval(interval);
    };
  }, [load]);

  return (
    <Link
      href="/dashboard/notifications"
      aria-label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}
      className="relative inline-flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Bell className="size-[18px]" aria-hidden="true" />
      {count > 0 ? (
        <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-5 text-white">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
