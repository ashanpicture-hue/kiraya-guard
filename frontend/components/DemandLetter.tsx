"use client";

import React, { useMemo } from "react";
import { useTranslations } from "next-intl";
import { ListenButton } from "./ListenButton";
import { cn } from "@/lib/utils";

interface DemandLetterProps {
  html: string;
  className?: string;
}

/**
 * Lightweight HTML sanitizer — strips event handlers and javascript: hrefs.
 * No new dependency required; runs in the browser only.
 * For stronger sanitisation add DOMPurify when the bundle budget allows.
 */
function sanitizeHtml(dirty: string): string {
  if (typeof window === "undefined") return "";
  const parser = new DOMParser();
  const doc = parser.parseFromString(dirty, "text/html");

  // Remove dangerous elements entirely
  const DENY_TAGS = ["script", "style", "iframe", "object", "embed", "form", "input", "button"];
  DENY_TAGS.forEach((tag) => {
    doc.querySelectorAll(tag).forEach((el) => el.remove());
  });

  // Strip event handler attributes and javascript: hrefs from every element
  doc.querySelectorAll("*").forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      if (
        attr.name.startsWith("on") ||
        (attr.name === "href" && attr.value.trim().toLowerCase().startsWith("javascript:")) ||
        (attr.name === "src" && attr.value.trim().toLowerCase().startsWith("javascript:"))
      ) {
        el.removeAttribute(attr.name);
      }
    });
  });

  return doc.body.innerHTML;
}

export function DemandLetter({ html, className }: DemandLetterProps) {
  const t = useTranslations();
  const safeHtml = useMemo(() => sanitizeHtml(html), [html]);

  return (
    <div className={cn("max-w-4xl mx-auto space-y-4", className)}>
      <div className="flex justify-between items-start">
        <h2 className="text-xl font-semibold">{t("letterTitle")}</h2>
        <ListenButton text={html.replace(/<[^>]*>/g, "").slice(0, 200)} className="h-10 w-10 rounded-full" />
      </div>
      <div
        className="border border-gray-200 rounded-xl p-6 bg-white font-serif text-sm leading-relaxed"
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
    </div>
  );
}

