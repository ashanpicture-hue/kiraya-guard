"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant =
  | "default"
  | "outline"
  | "ghost"
  | "destructive"
  | "link"
  | "secondary";
type ButtonSize = "default" | "sm" | "lg" | "icon" | "icon-sm" | "icon-lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  default:
    "bg-[var(--accent-emerald)] text-white hover:bg-[var(--accent-emerald-hover)] shadow-sm",
  outline:
    "border border-[var(--border-hairline)] bg-white text-[var(--ink-primary)] hover:bg-[#fbf9f5] shadow-xs",
  ghost:
    "text-[var(--ink-primary)] hover:bg-black/5",
  destructive:
    "bg-[#9e2a2b] text-white hover:bg-[#822021] shadow-sm",
  link:
    "text-[var(--accent-emerald)] underline-offset-4 hover:underline p-0 h-auto",
  secondary:
    "bg-[#f3efe6] text-[var(--ink-primary)] hover:bg-[#e9e3d5]",
};

const sizeClasses: Record<ButtonSize, string> = {
  default: "h-10 px-4 py-2",
  sm: "h-8 rounded-lg px-3 text-xs gap-1.5",
  lg: "h-11 rounded-xl px-6 text-base",
  icon: "size-10",
  "icon-sm": "size-8 rounded-lg",
  "icon-lg": "size-11 rounded-xl",
};

function buttonVariants({
  variant = "default",
  size = "default",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all cursor-pointer select-none",
    "active:scale-[0.98]",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-emerald)] focus-visible:ring-offset-2",
    "disabled:pointer-events-none disabled:opacity-50",
    "aria-invalid:border-[#9e2a2b] aria-invalid:ring-2 aria-invalid:ring-[#9e2a2b]/25",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    variantClasses[variant],
    sizeClasses[size],
    className
  );
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", type = "button", asChild = false, children, ...props }, ref) => {
    const classes = buttonVariants({ variant, size, className });

    if (asChild && React.isValidElement(children)) {
      const childProps = children.props as { className?: string };
      return React.cloneElement(
        children as React.ReactElement<Record<string, unknown>>,
        {
          "data-slot": "button",
          "data-variant": variant,
          "data-size": size,
          className: cn(classes, childProps.className),
          ...props,
        }
      );
    }

    return (
      <button
        ref={ref}
        type={type}
        data-slot="button"
        data-variant={variant}
        data-size={size}
        className={classes}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
export type { ButtonProps, ButtonVariant, ButtonSize };
