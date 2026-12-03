"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface AccordionContextValue {
  openValue: string | null;
  toggle: (val: string) => void;
}

const AccordionContext = React.createContext<AccordionContextValue>({
  openValue: null,
  toggle: () => {},
});

const AccordionItemContext = React.createContext<string>("");

interface AccordionProps extends React.HTMLAttributes<HTMLDivElement> {
  defaultValue?: string;
}

function Accordion({ defaultValue, className, children, ...props }: AccordionProps) {
  const [openValue, setOpenValue] = React.useState<string | null>(defaultValue ?? null);
  const toggle = React.useCallback((val: string) => {
    setOpenValue((prev) => (prev === val ? null : val));
  }, []);

  return (
    <AccordionContext.Provider value={{ openValue, toggle }}>
      <div
        data-slot="accordion"
        className={cn("divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-white", className)}
        {...props}
      >
        {children}
      </div>
    </AccordionContext.Provider>
  );
}

interface AccordionItemProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
}

function AccordionItem({ value, className, children, ...props }: AccordionItemProps) {
  return (
    <AccordionItemContext.Provider value={value}>
      <div data-slot="accordion-item" className={cn("px-5", className)} {...props}>
        {children}
      </div>
    </AccordionItemContext.Provider>
  );
}

const AccordionTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, children, onClick, ...props }, ref) => {
  const { openValue, toggle } = React.useContext(AccordionContext);
  const itemValue = React.useContext(AccordionItemContext);
  const isOpen = openValue === itemValue;

  return (
    <button
      ref={ref}
      type="button"
      aria-expanded={isOpen}
      data-slot="accordion-trigger"
      data-state={isOpen ? "open" : "closed"}
      onClick={(e) => {
        onClick?.(e);
        toggle(itemValue);
      }}
      className={cn(
        "flex w-full items-center justify-between gap-4 py-4 text-start text-sm sm:text-base font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-emerald)] transition-colors cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-emerald)] rounded-lg",
        className
      )}
      {...props}
    >
      <span>{children}</span>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={cn(
          "size-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-200",
          isOpen && "rotate-180 text-[var(--accent-emerald)]"
        )}
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
  );
});
AccordionTrigger.displayName = "AccordionTrigger";

const AccordionContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => {
  const { openValue } = React.useContext(AccordionContext);
  const itemValue = React.useContext(AccordionItemContext);
  const isOpen = openValue === itemValue;

  if (!isOpen) return null;

  return (
    <div
      ref={ref}
      data-slot="accordion-content"
      className={cn("pb-4 text-sm text-[var(--ink-muted)] leading-relaxed", className)}
      {...props}
    >
      {children}
    </div>
  );
});
AccordionContent.displayName = "AccordionContent";

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
