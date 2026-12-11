"use client";

import { Card, Notice, Screen } from "@/components/ui";
import { ME_TIME } from "@/lib/config/me-time";
import { useI18n } from "@/lib/i18n/context";
import Link from "next/link";

export function MeTimeScreen() {
  const { t, lang } = useI18n();
  return (
    <Screen>
      <h1 className="font-serif text-[1.7rem] font-medium">{t("meTime")}</h1>
      <p className="mt-2 text-sm leading-5 text-muted">{t("meTimeNote")}</p>
      <div className="mt-5 flex flex-col gap-3">
        {ME_TIME.map((card) => (
          <Card key={card.id}>
            <h2 className="font-serif text-lg">{card.title[lang]}</h2>
            <p className="mt-2 text-sm leading-5">{card.body[lang]}</p>
            {card.id === "gratitude" ? (
              <Link href="/journal/new" className="mt-3 inline-block text-sm text-sage-deep">
                {t("journalLink")}
              </Link>
            ) : null}
          </Card>
        ))}
      </div>
      <div className="mt-4">
        <Notice>{t("noOils")}</Notice>
      </div>
    </Screen>
  );
}
