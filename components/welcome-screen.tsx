"use client";

import { useI18n } from "@/lib/i18n/context";
import Link from "next/link";

export function WelcomeScreen() {
  const { t, setWelcomed, lang, setLang, dedication } = useI18n();
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
      <div className="mx-auto mt-6 h-0.5 w-7 bg-gold-deep" />
      <p className="mt-4 font-serif text-[15px] tracking-[0.16em]">Glow Ritual</p>
      <div className="flex-1" />
      <h1 className="font-serif text-[1.7rem] leading-snug font-medium">{t("welcomeTitle")}</h1>
      <p className="mt-3 text-[15px] leading-6 text-muted">{t("welcomeBody")}</p>
      <div className="mt-5 rounded-2xl border border-line-strong border-t-[3px] border-t-rose-deep bg-paper px-4 py-3 text-left">
        <p className="text-[10px] tracking-[0.14em] text-muted uppercase">{t("dedicationLabel")}</p>
        <p className="mt-2 font-serif text-[15px] leading-6 italic">{dedication}</p>
      </div>
      <div className="flex-1" />
      <button
        type="button"
        className="flex min-h-12 w-full items-center justify-center rounded-full bg-sage text-[15px] font-semibold text-ink"
        onClick={() => setWelcomed(true)}
      >
        {t("begin")}
      </button>
      <Link href="/install" className="mt-4 text-sm text-muted">
        {t("howToInstall")}
      </Link>
      <button
        type="button"
        className="mt-3 text-sm text-muted"
        onClick={() => setLang(lang === "sk" ? "en" : "sk")}
      >
        {lang === "sk" ? "English" : "Slovenčina"}
      </button>
    </div>
  );
}
