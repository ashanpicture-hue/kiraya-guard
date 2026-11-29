"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { ListenButton } from "./ListenButton";
import { cn } from "@/lib/utils";

interface Defect {
  type: string;
  location: string;
  severity: "low" | "medium" | "high";
  frame_id: string;
  timestamp?: string;
  thumbnail?: string;
}

interface DefectListProps {
  defects: Defect[];
  className?: string;
}

export function DefectList({ defects, className }: DefectListProps) {
  const t = useTranslations();

  const severityColor = (severity: string) => {
    switch (severity) {
      case "low": return "bg-green-100 text-green-800";
      case "medium": return "bg-amber-100 text-amber-800";
      case "high": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  if (defects.length === 0) {
    return (
      <div className={cn("text-center py-8 text-muted-foreground", className)}>
        {t("noDefects")}
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      {defects.map((defect, i) => (
        <div key={i} className="flex flex-col gap-2 p-3 rounded-lg border border-gray-200 bg-white">
          {defect.thumbnail && (
            <img
              src={defect.thumbnail}
              alt={t("defects")}
              className="w-full h-32 object-cover rounded-md"
              aria-label={t("defects")}
            />
          )}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className={`px-2 py-1 rounded text-xs font-medium ${severityColor(defect.severity)}`}>
              {defect.severity}
            </span>
            <span className="text-muted-foreground">{defect.location}</span>
            {defect.timestamp && (
              <span className="text-muted-foreground text-xs">{defect.timestamp}</span>
            )}
          </div>
          <ListenButton
            text={`${defect.type} ${defect.location} ${defect.severity}`}
            className="h-9 w-9 rounded-full ml-auto"
          />
        </div>
      ))}
    </div>
  );
}
