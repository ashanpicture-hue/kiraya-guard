"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    data-slot="textarea"
    className={cn(
      "flex min-h-[88px] w-full rounded-xl border border-[var(--border-hairline)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)] transition-colors resize-none",
      "placeholder:text-[var(--ink-muted)]/75",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-emerald)] focus-visible:ring-offset-1 focus-visible:border-[var(--accent-emerald)]",
      "aria-invalid:border-[#9e2a2b] aria-invalid:ring-2 aria-invalid:ring-[#9e2a2b]/25",
      "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
      "rtl:text-right",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export { Textarea };
