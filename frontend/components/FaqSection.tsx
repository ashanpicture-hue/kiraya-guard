"use client";

import React from "react";
import { useTranslations } from "next-intl";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { FadeContent } from "@/components/FadeContent";

export function FaqSection() {
  const t = useTranslations();

  const faqs = [
    { id: "faq-1", q: t("faq1Q"), a: t("faq1A") },
    { id: "faq-2", q: t("faq2Q"), a: t("faq2A") },
    { id: "faq-3", q: t("faq3Q"), a: t("faq3A") },
    { id: "faq-4", q: t("faq4Q"), a: t("faq4A") },
  ];

  return (
    <FadeContent delay={60} yOffset={12}>
      <section aria-labelledby="faq-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="faq-heading"
            className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
          >
            {t("faqHeading")}
          </h2>
          <p className="text-sm text-[var(--ink-muted)]">
            {t("faqSubheading")}
          </p>
        </div>

        <Accordion defaultValue="faq-1">
          {faqs.map((item) => (
            <AccordionItem key={item.id} value={item.id}>
              <AccordionTrigger>{item.q}</AccordionTrigger>
              <AccordionContent>{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </FadeContent>
  );
}
