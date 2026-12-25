import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide [&_svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "border-border bg-transparent text-foreground",
        accent: "border-transparent bg-accent-soft text-primary",
        success: "border-transparent bg-success-soft text-success",
        warning: "border-transparent bg-warning-soft text-warning",
        danger: "border-transparent bg-destructive/12 text-destructive",
        info: "border-transparent bg-info-soft text-info",
        glass: "border-white/25 bg-black/55 text-white backdrop-blur-sm",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export function Badge({ className, variant, ...props }) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

const ORDER_VARIANTS = {
  pending: "warning",
  confirmed: "info",
  shipped: "info",
  delivered: "success",
  cancelled: "secondary",
  refunded: "danger",
  unpaid: "warning",
  paid: "success",
  failed: "danger",
  approved: "success",
  rejected: "danger",
  sold: "secondary",
  active: "success",
  banned: "danger",
};

export function StatusBadge({ status, label, className }) {
  return (
    <Badge variant={ORDER_VARIANTS[status] || "secondary"} className={className}>
      {label || status}
    </Badge>
  );
}
