"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { LogIn } from "@/components/icons";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { saveReturnUrl } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface LoginButtonProps {
  href?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  showIcon?: boolean;
  label?: string;
  className?: string;
  onClick?: () => void;
}

export function LoginButton({
  href = "/login",
  variant = "default",
  size = "sm",
  showIcon = true,
  label,
  className,
  onClick,
}: LoginButtonProps) {
  const t = useTranslations();

  return (
    <Button
      asChild
      variant={variant}
      size={size}
      className={cn("font-semibold", className)}
    >
      <Link
        href={href}
        onClick={() => {
          saveReturnUrl();
          onClick?.();
        }}
      >
        {showIcon && <LogIn data-icon="inline-start" aria-hidden="true" />}
        <span>{label ?? t("signIn")}</span>
      </Link>
    </Button>
  );
}
