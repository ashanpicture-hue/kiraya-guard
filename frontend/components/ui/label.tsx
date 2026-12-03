"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label
      ref={ref}
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-sm font-medium leading-none text-[var(--ink-primary)] select-none",
        "group-data-[disabled=true]/field:pointer-events-none group-data-[disabled=true]/field:opacity-50",
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        "rtl:text-right",
        className
      )}
      {...props}
    />
  )
);
Label.displayName = "Label";

export { Label };
