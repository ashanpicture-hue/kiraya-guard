"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { ListenButton } from "./ListenButton";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { cn } from "@/lib/utils";

interface Difference {
  item?: string;
  label: "normal_wear" | "tenant_damage";
  move_in_frame_id?: string;
  move_out_frame_id?: string;
}

interface MoveOutComparisonProps {
  differences: Difference[];
  className?: string;
}

export function MoveOutComparison({ differences, className }: MoveOutComparisonProps) {
  const t = useTranslations();

  const badgeStyle = (label: string) => {
    return label === "tenant_damage"
      ? "bg-red-100 text-red-800 border-red-200"
      : "bg-green-100 text-green-800 border-green-200";
  };

  if (differences.length === 0) {
    return (
      <div className={cn("text-center py-8 text-muted-foreground", className)}>
        {t("noDefects")}
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      {differences.map((diff, i) => (
        <div key={i} className="flex flex-col gap-2 p-3 rounded-lg border border-gray-200 bg-white">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium">{diff.item || t("defects")}</p>
              <p className="text-xs text-muted-foreground">
                {t("frameId")}: {diff.move_in_frame_id || "-"} → {diff.move_out_frame_id || "-"}
              </p>
            </div>
            <span className={`px-3 py-1 rounded text-xs font-medium border ${badgeStyle(diff.label)}`}>
              {diff.label === "tenant_damage" ? t("tenantDamage") : t("normalWear")}
            </span>
          </div>
          <ListenButton
            text={`${diff.item || ""} ${diff.label === "tenant_damage" ? t("tenantDamage") : t("normalWear")}`}
            className="h-9 w-9 rounded-full mt-2"
          />
        </div>
      ))}
    </div>
  );
}
