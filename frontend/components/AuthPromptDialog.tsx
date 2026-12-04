"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { saveReturnUrl } from "@/lib/auth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface AuthPromptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  featureTitle?: string;
  featureDescription?: string;
}

export function AuthPromptDialog({
  open,
  onOpenChange,
  featureTitle = "Sign in to continue",
  featureDescription = "Scanning agreements, inspecting rooms, and previewing move-out comparisons are free without an account. Sign in or create an account to save evidence to the cloud, share landlord acknowledgment links, sync across devices, or export formal letters.",
}: AuthPromptDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto sm:mx-0 mb-2 h-11 w-11 rounded-xl bg-[var(--accent-emerald)] text-white flex items-center justify-center shadow-sm">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <DialogTitle>{featureTitle}</DialogTitle>
          <DialogDescription className="leading-relaxed pt-1">
            {featureDescription}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="pt-2 sm:justify-start">
          <Link href="/login" onClick={() => saveReturnUrl()} className="flex-1">
            <Button className="w-full h-11 rounded-xl bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] font-semibold">
              Sign in
            </Button>
          </Link>
          <Link href="/signup" onClick={() => saveReturnUrl()} className="flex-1">
            <Button
              variant="outline"
              className="w-full h-11 rounded-xl font-semibold"
            >
              Create account
            </Button>
          </Link>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
