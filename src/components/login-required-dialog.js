"use client";

import Link from "next/link";
import { Lock, LogIn, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Reusable dialog shown whenever a logged-out visitor tries to perform
 * a protected action (wishlist, checkout, review, seller application).
 */
export default function LoginRequiredDialog({
  open,
  onOpenChange,
  title = "Sign in required",
  description = "Please sign in or create an account to continue with this action.",
  redirectTo = "/",
}) {
  const safePath =
    typeof redirectTo === "string" && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
      ? redirectTo
      : "/";
  const encodedRedirect = encodeURIComponent(safePath);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mb-2 grid size-11 place-items-center rounded-full bg-accent-soft text-primary">
            <Lock className="size-5" aria-hidden="true" />
          </div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <DialogFooter className="mt-2 sm:flex-row">
          <Button asChild variant="outline" className="flex-1" onClick={() => onOpenChange?.(false)}>
            <Link href={`/register?redirect=${encodedRedirect}`}>
              <UserPlus aria-hidden="true" />
              Register
            </Link>
          </Button>
          <Button asChild className="flex-1" onClick={() => onOpenChange?.(false)}>
            <Link href={`/login?redirect=${encodedRedirect}`}>
              <LogIn aria-hidden="true" />
              Sign in
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
