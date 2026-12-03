"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    data-slot="input"
    className={cn(
      "flex h-10 w-full min-w-0 rounded-lg border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm text-[var(--ink-primary)] transition-colors",
      "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[var(--ink-primary)]",
      "placeholder:text-[var(--ink-muted)]/70",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-emerald)] focus-visible:ring-offset-1 focus-visible:border-[var(--accent-emerald)]",
      "aria-invalid:border-[#9e2a2b] aria-invalid:ring-2 aria-invalid:ring-[#9e2a2b]/25",
      "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
      "rtl:text-right",
      className
    )}
    ref={ref}
    {...props}
  />
));
Input.displayName = "Input";

export { Input };
