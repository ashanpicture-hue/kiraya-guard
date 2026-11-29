"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { ListenButton } from "./ListenButton";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { cn } from "@/lib/utils";

interface CaseCardProps {
  title: string;
  deadline?: string;
  rent?: string;
  onPress: () => void;
  className?: string;
}

export function CaseCard({ title, deadline, rent, onPress, className }: CaseCardProps) {
  const t = useTranslations();

  return (
    <Card
      onClick={onPress}
      className={cn("cursor-pointer hover:shadow-md transition-shadow", className)}
    >
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {deadline && (
          <div className="flex justify-between text-sm">
            <span>{t("nextDeadline")}</span>
            <span className="font-medium">{deadline}</span>
          </div>
        )}
        {rent && (
          <div className="flex justify-between text-sm">
            <span>{t("rentReminder")}</span>
            <span className="font-medium">{rent}</span>
          </div>
        )}
        <ListenButton text={title} className="h-9 w-9 rounded-full" />
      </CardContent>
    </Card>
  );
}
