"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { ListenButton } from "./ListenButton";
import { cn } from "@/lib/utils";

interface DemandLetterProps {
  html: string;
  className?: string;
}

export function DemandLetter({ html, className }: DemandLetterProps) {
  const t = useTranslations();

  return (
    <div className={cn("max-w-4xl mx-auto space-y-4", className)}>
      <div className="flex justify-between items-start">
        <h2 className="text-xl font-semibold">{t("letterTitle")}</h2>
        <ListenButton text={html.replace(/<[^>]*>/g, "").slice(0, 200)} className="h-10 w-10 rounded-full" />
      </div>
      <div
        className="border border-gray-200 rounded-xl p-6 bg-white font-serif text-sm leading-relaxed"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
