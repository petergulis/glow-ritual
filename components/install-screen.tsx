"use client";

import { Screen } from "@/components/ui";
import { useI18n } from "@/lib/i18n/context";
import Link from "next/link";

export function InstallScreen() {
  const { t } = useI18n();
  return (
    <Screen>
      <Link href="/" className="text-sm text-muted">
        {t("back")}
      </Link>
      <h1 className="mt-3 font-serif text-[1.7rem] font-medium">{t("install")}</h1>
      <p className="mt-3 text-[15px]">{t("installLead")}</p>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-[15px] leading-6">
        <li>{t("install1")}</li>
        <li>{t("install2")}</li>
        <li>{t("install3")}</li>
      </ol>
      <p className="mt-5 text-sm text-muted">{t("installNoMagic")}</p>
    </Screen>
  );
}
