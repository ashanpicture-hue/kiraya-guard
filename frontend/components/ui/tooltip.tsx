"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const TooltipContext = React.createContext<{
  open: boolean;
  setOpen: (v: boolean) => void;
  id: string;
}>({ open: false, setOpen: () => {}, id: "" });

function TooltipProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function Tooltip({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const id = React.useId();
  return (
    <TooltipContext.Provider value={{ open, setOpen, id }}>
      <div className="relative inline-flex">{children}</div>
    </TooltipContext.Provider>
  );
}

const TooltipTrigger = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { asChild?: boolean }
>(({ children, asChild, ...props }, ref) => {
  const { setOpen, id } = React.useContext(TooltipContext);
  return (
    <div
      ref={ref}
      aria-describedby={id}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      className="inline-flex"
      {...props}
    >
      {children}
    </div>
  );
});
TooltipTrigger.displayName = "TooltipTrigger";

const TooltipContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => {
  const { open, id } = React.useContext(TooltipContext);
  return (
    <div
      ref={ref}
      id={id}
      role="tooltip"
      data-slot="tooltip-content"
      className={cn(
        "pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 whitespace-nowrap rounded-lg bg-[#161b18] px-2.5 py-1.5 text-[11px] font-medium text-[#f4f1ea] shadow-md transition-all duration-150",
        open ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});
TooltipContent.displayName = "TooltipContent";

export { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent };
