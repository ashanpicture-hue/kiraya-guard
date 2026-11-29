"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { NextIntlClientProvider } from "next-intl";
import urMessages from "@/messages/ur.json";
import enMessages from "@/messages/en.json";

export type Locale = "ur" | "en";

interface LocaleContextValue {
  locale: Locale;
  dir: "rtl" | "ltr";
  toggleLocale: () => void;
  setLocale: (locale: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "en",
  dir: "ltr",
  toggleLocale: () => {},
  setLocale: () => {},
});

export function useAppLocale() {
  return useContext(LocaleContext);
}

export function IntlProviderWrapper({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("kg_locale");
      if (saved === "en" || saved === "ur") {
        setLocaleState(saved);
      }
    } catch {}
  }, []);

  const dir: "rtl" | "ltr" = locale === "ur" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem("kg_locale", next);
    } catch {}
  };

  const toggleLocale = () => {
    setLocale(locale === "ur" ? "en" : "ur");
  };

  const messages = locale === "ur" ? urMessages : enMessages;

  return (
    <LocaleContext.Provider value={{ locale, dir, toggleLocale, setLocale }}>
      <NextIntlClientProvider
        locale={locale}
        messages={messages}
        timeZone="Asia/Karachi"
      >
        {children}
      </NextIntlClientProvider>
    </LocaleContext.Provider>
  );
}
