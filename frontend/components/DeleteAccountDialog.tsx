"use client";

import React, { useState } from "react";
import { AlertTriangle } from "@/components/icons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DeleteAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmDelete: () => Promise<void>;
}

const DELETION_ITEMS = [
  {
    num: "01",
    title: "Tenancy Agreements & AI Reports",
    desc: "All saved rental agreements, flagged clauses, and bilingual summaries will be erased.",
  },
  {
    num: "02",
    title: "Room Inspection Photos & Notes",
    desc: "All timestamped move-in and move-out photos and voice notes will be permanently removed.",
  },
  {
    num: "03",
    title: "Landlord Links & Demand Letters",
    desc: "Shared acknowledgment links and generated deposit return letters will be invalidated immediately.",
  },
  {
    num: "04",
    title: "Account & Authentication",
    desc: "Your login profile and active session will be deleted effective immediately.",
  },
] as const;

export function DeleteAccountDialog({
  open,
  onOpenChange,
  onConfirmDelete,
}: DeleteAccountDialogProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onConfirmDelete();
    } catch (err: any) {
      setError(err?.message || "Failed to delete account. Please try again.");
      setDeleting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!deleting) {
          setError(null);
          onOpenChange(next);
        }
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="mx-auto sm:mx-0 mb-1 h-11 w-11 rounded-xl bg-[#9e2a2b]/10 text-[#9e2a2b] flex items-center justify-center">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <DialogTitle className="text-[#7c1d1e]">
            Delete your account permanently?
          </DialogTitle>
          <DialogDescription className="leading-relaxed">
            This action takes effect immediately. Once deleted, <strong>no data can be recovered</strong>.
          </DialogDescription>
        </DialogHeader>

        {/* Numbered 1 - 2 - 3 - 4 Breakdown */}
        <ol className="flex flex-col gap-2.5" aria-label="Data to be deleted">
          {DELETION_ITEMS.map((item) => (
            <li
              key={item.num}
              className="flex items-start gap-3 rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] p-3"
            >
              <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-[#9e2a2b]/10 font-mono text-[11px] font-bold text-[#9e2a2b]">
                {item.num}
              </span>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-semibold text-[var(--ink-primary)]">
                  {item.title}
                </div>
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <Alert variant="destructive">
          <AlertTriangle aria-hidden="true" />
          <AlertTitle className="text-xs uppercase tracking-wide">
            Immediate &amp; Irreversible
          </AlertTitle>
          <AlertDescription className="text-xs">
            All account data will be deleted effective immediately. No data will be recovered.
          </AlertDescription>
        </Alert>

        {error && (
          <p role="alert" className="text-xs font-medium text-[#9e2a2b]">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={deleting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleting}
            onClick={handleConfirm}
          >
            {deleting ? "Deleting account…" : "Delete Account Permanently"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
