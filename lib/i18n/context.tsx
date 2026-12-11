"use client";

import { DEDICATION } from "@/lib/config/app-config";
import { notifyStore, readStored, STORAGE, subscribeStore } from "@/lib/client/storage";
import { en } from "@/lib/i18n/en";
import { sk, type MessageKey } from "@/lib/i18n/sk";
import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";

export type Lang = "sk" | "en";

type I18nValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  welcomed: boolean;
  setWelcomed: (value: boolean) => void;
  dedication: string;
  setDedication: (value: string) => void;
};

const I18nContext = createContext<I18nValue | null>(null);
const dictionaries = { sk, en };
const PENDING = "\0";

function format(template: string, vars?: Record<string, string | number>) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ""));
}

function writeStored(key: string, value: string | null) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  notifyStore();
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const langRaw = useSyncExternalStore(subscribeStore, () => readStored(STORAGE.lang), () => PENDING);
  const welcomedRaw = useSyncExternalStore(subscribeStore, () => readStored(STORAGE.welcomed), () => PENDING);
  const dedicationRaw = useSyncExternalStore(
    subscribeStore,
    () => readStored(STORAGE.dedication),
    () => PENDING,
  );
  const ready = langRaw !== PENDING;
  const lang: Lang = langRaw === "en" ? "en" : "sk";
  const welcomed = welcomedRaw === "1";
  const customDedication = dedicationRaw === PENDING ? "" : dedicationRaw;

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = lang;
  }, [lang, ready]);

  const value = useMemo<I18nValue>(() => {
    const messages = dictionaries[lang];
    return {
      lang,
      setLang: (next) => writeStored(STORAGE.lang, next),
      t: (key, vars) => format(messages[key], vars),
      welcomed,
      setWelcomed: (next) => writeStored(STORAGE.welcomed, next ? "1" : "0"),
      dedication: customDedication.trim() ? customDedication : DEDICATION[lang],
      setDedication: (next) => writeStored(STORAGE.dedication, next.trim() ? next.trim() : null),
    };
  }, [customDedication, lang, welcomed]);

  if (!ready) return <div className="min-h-dvh bg-cream" />;
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n needs I18nProvider");
  return value;
}
