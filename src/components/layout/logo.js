import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[11px] bg-gradient-to-br from-accent to-primary text-white shadow-sm",
        className
      )}
    >
      <span className="font-display -mt-0.5 text-[22px] font-bold leading-none">b</span>
      <span className="absolute bottom-1 right-1 size-1.5 rounded-full bg-white/70" />
    </span>
  );
}

export function Logo({ href = "/", className, markClassName, onDark = false }) {
  return (
    <Link
      href={href}
      aria-label="Bechedaw.com — home"
      className={cn("inline-flex shrink-0 items-center gap-2.5 rounded-lg", className)}
    >
      <LogoMark className={markClassName} />
      <span className="flex items-baseline gap-0.5">
        <span className={cn("font-display text-[1.35rem] font-semibold leading-none tracking-tight", onDark ? "text-white" : "text-foreground")}>
          Bechedaw
        </span>
        <span className={cn("text-[0.72rem] font-semibold tracking-tight", onDark ? "text-white/65" : "text-muted-foreground")}>.com</span>
      </span>
    </Link>
  );
}
