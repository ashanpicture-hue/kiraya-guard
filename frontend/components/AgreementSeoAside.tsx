"use client";

import { useTranslations } from "next-intl";

export function AgreementSeoAside() {
  const t = useTranslations();
  return (
    <aside
      aria-label={t("agreementSeoTitle")}
      className="max-w-2xl mx-auto px-4 pb-10 pt-4 text-xs text-[var(--ink-muted)] leading-relaxed rtl:leading-[2.0] space-y-2 border-t border-[var(--border-hairline)]"
    >
      <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
        {t("agreementSeoTitle")}
      </h2>
      <p>{t("agreementSeoDesc")}</p>
    </aside>
  );
}
