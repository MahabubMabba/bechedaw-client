import { cn } from "@/lib/utils";

export function TableWrapper({ className, children }) {
  return (
    <div className={cn("overflow-hidden rounded-[var(--radius)] border border-border bg-card shadow-[var(--shadow-card)]", className)}>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

export function Table({ className, ...props }) {
  return <table className={cn("w-full caption-bottom text-sm", className)} {...props} />;
}

export function THead({ className, ...props }) {
  return <thead className={cn("border-b border-border bg-secondary/50 text-left", className)} {...props} />;
}

export function TBody({ className, ...props }) {
  return <tbody className={cn("divide-y divide-border", className)} {...props} />;
}

export function TR({ className, ...props }) {
  return <tr className={cn("transition-colors hover:bg-secondary/30", className)} {...props} />;
}

export function TH({ className, ...props }) {
  return (
    <th
      scope="col"
      className={cn("whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground", className)}
      {...props}
    />
  );
}

export function TD({ className, ...props }) {
  return <td className={cn("px-4 py-3 align-middle text-foreground/90", className)} {...props} />;
}
