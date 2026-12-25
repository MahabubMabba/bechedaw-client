import { Skeleton } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const TONES = {
  default: "bg-accent-soft text-primary",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  info: "bg-info-soft text-info",
  danger: "bg-destructive/12 text-destructive",
};

export default function StatCard({ label, value, hint, icon: Icon, tone = "default", loading = false, className }) {
  return (
    <div className={cn("rounded-[var(--radius)] border border-border bg-card p-5 shadow-[var(--shadow-card)]", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="mt-2 h-8 w-24" />
          ) : (
            <p className="mt-1.5 truncate font-display text-[1.7rem] font-semibold leading-tight tracking-tight text-foreground">{value}</p>
          )}
          {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        {Icon ? (
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", TONES[tone] || TONES.default)}>
            <Icon className="size-[18px]" aria-hidden="true" />
          </span>
        ) : null}
      </div>
    </div>
  );
}
