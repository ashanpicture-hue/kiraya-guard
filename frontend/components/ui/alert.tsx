"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type AlertVariant = "default" | "destructive" | "warning" | "success";

interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
}

const variantClasses: Record<AlertVariant, string> = {
  default:
    "border-[var(--border-hairline)] bg-white text-[var(--ink-primary)]",
  destructive:
    "border-[#9e2a2b]/30 bg-[#fffafa] text-[#7c1d1e] [&>svg]:text-[#9e2a2b]",
  warning:
    "border-[#b47b2b]/30 bg-[#fdf8ee] text-[#7a5116] [&>svg]:text-[#b47b2b]",
  success:
    "border-[#0f3d2e]/25 bg-emerald-50/70 text-[#0f3d2e] [&>svg]:text-[#0f3d2e]",
};

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant = "default", ...props }, ref) => {
    return (
      <div
        ref={ref}
        data-slot="alert"
        role="alert"
        className={cn(
          "relative w-full rounded-xl border px-4 py-3.5 text-sm grid has-[>svg]:grid-cols-[1rem_1fr] grid-cols-[0_1fr] has-[>svg]:gap-x-3 gap-y-1 items-start [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current",
          variantClasses[variant],
          className
        )}
        {...props}
      />
    );
  }
);
Alert.displayName = "Alert";

const AlertTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h2
    ref={ref}
    data-slot="alert-title"
    className={cn("col-start-2 font-semibold leading-snug tracking-tight", className)}
    {...props}
  />
));
AlertTitle.displayName = "AlertTitle";

const AlertDescription = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="alert-description"
    className={cn("col-start-2 text-sm opacity-90 [&_p]:leading-relaxed", className)}
    {...props}
  />
));
AlertDescription.displayName = "AlertDescription";

export { Alert, AlertTitle, AlertDescription };
export type { AlertProps, AlertVariant };
