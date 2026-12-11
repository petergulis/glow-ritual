"use client";

import { Card, Screen } from "@/components/ui";
import { useI18n } from "@/lib/i18n/context";
import Link from "next/link";

export function RoutineHome() {
  const { t } = useI18n();
  return (
    <Screen>
      <h1 className="font-serif text-[1.7rem] font-medium">{t("routine")}</h1>
      <p className="mt-2 text-sm leading-5 text-muted">{t("routineIntro")}</p>
      <Link href="/routine/morning" className="mt-5 block">
        <Card>
          <h2 className="font-serif text-lg">{t("morning")}</h2>
          <p className="mt-1 text-sm text-muted">{t("morningSummary")}</p>
        </Card>
      </Link>
      <Link href="/routine/evening" className="mt-3 block">
        <Card>
          <h2 className="font-serif text-lg">{t("evening")}</h2>
          <p className="mt-1 text-sm text-muted">{t("eveningSummary")}</p>
        </Card>
      </Link>
    </Screen>
  );
}
