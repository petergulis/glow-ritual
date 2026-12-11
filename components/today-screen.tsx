"use client";

import { Card, Screen } from "@/components/ui";
import { STORAGE, type ReminderDraft } from "@/lib/client/storage";
import { stepsFor } from "@/lib/config/routines";
import { disabledStepIds, getDb, isLedHidden } from "@/lib/db";
import { useI18n } from "@/lib/i18n/context";
import { formatLongDate, hourInZone, localDateKey } from "@/lib/utils/date";
import { Settings } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

type TodayState = {
  morningDone: number;
  morningTotal: number;
  eveningDone: number;
  eveningTotal: number;
  ledHidden: boolean;
  ledTime?: string;
};

export function TodayScreen() {
  const { t, lang } = useI18n();
  const [state, setState] = useState<TodayState | null>(null);
  const [storageError, setStorageError] = useState(false);
  const now = new Date();
  const hour = hourInZone(now);
  const greeting = hour < 12 ? t("goodMorning") : hour < 18 ? t("goodAfternoon") : t("goodEvening");
  const lede = hour < 12 ? t("ledeMorning") : hour < 18 ? t("ledeDay") : t("ledeEvening");

  useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const date = localDateKey();
        const disabled = new Set(await disabledStepIds());
        const completions = await getDb().completions.where("date").equals(date).toArray();
        const done = new Set(
          completions.filter((item) => item.status === "done").map((item) => item.stepId),
        );
        const count = (routine: "morning" | "evening") => {
          const steps = stepsFor(routine).filter((step) => !disabled.has(step.id));
          return {
            total: steps.length,
            done: steps.filter((step) => done.has(step.id)).length,
          };
        };
        const morning = count("morning");
        const evening = count("evening");
        const hidden = await isLedHidden();
        let ledTime: string | undefined;
        const raw = localStorage.getItem(STORAGE.reminders);
        if (raw) {
          const draft = JSON.parse(raw) as ReminderDraft;
          if (draft.ledEnabled) ledTime = draft.ledTime;
        }
        if (!cancel) {
          setState({
            morningDone: morning.done,
            morningTotal: morning.total,
            eveningDone: evening.done,
            eveningTotal: evening.total,
            ledHidden: hidden,
            ledTime,
          });
        }
      } catch {
        if (!cancel) setStorageError(true);
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  return (
    <Screen>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-[1.7rem] leading-tight font-medium">{greeting}</h1>
          <p className="mt-1 text-sm text-muted">{formatLongDate(now, lang)}</p>
        </div>
        <Link
          href="/settings"
          aria-label={t("openSettings")}
          className="mt-1 flex h-11 w-11 items-center justify-center text-muted"
        >
          <Settings size={18} strokeWidth={1.6} />
        </Link>
      </div>
      <p className="mt-3 text-[15px]">{lede}</p>
      {storageError ? <p className="mt-4 text-sm text-muted">{t("storageError")}</p> : null}

      <Link href="/routine/morning" className="mt-5 block">
        <Card>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-serif text-lg">{t("morning")}</h2>
            <span className="text-sm text-sage-deep">
              {t("countOf", {
                done: state?.morningDone ?? 0,
                total: state?.morningTotal ?? 4,
              })}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">{t("morningSummary")}</p>
          <Progress
            done={state?.morningDone ?? 0}
            total={state?.morningTotal ?? 4}
          />
          {state && state.morningTotal > 0 && state.morningDone === state.morningTotal ? (
            <p className="mt-2 text-sm text-muted">{t("doneQuiet")}</p>
          ) : null}
        </Card>
      </Link>

      <Link href="/routine/evening" className="mt-3 block">
        <Card>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-serif text-lg">{t("evening")}</h2>
            <span className="text-sm text-muted">
              {t("countOf", {
                done: state?.eveningDone ?? 0,
                total: state?.eveningTotal ?? 3,
              })}
            </span>
          </div>
          <p className="mt-1 text-[15px]">{t("eveningReady")}</p>
          <p className="mt-1 text-sm text-muted">{t("eveningSummary")}</p>
          <Progress done={state?.eveningDone ?? 0} total={state?.eveningTotal ?? 3} />
        </Card>
      </Link>

      {state?.ledHidden ? null : (
        <Link href="/led" className="mt-3 block">
          <Card>
            <h2 className="font-serif text-lg">{t("led")}</h2>
            <p className="mt-1 text-sm text-muted">
              {state?.ledTime ? t("ledAt", { time: state.ledTime }) : t("ledNone")}
            </p>
          </Card>
        </Link>
      )}

      <Link href="/me-time" className="mt-3 block">
        <Card>
          <h2 className="font-serif text-lg">{t("moment")}</h2>
          <p className="mt-1 text-sm text-muted">{t("momentLine")}</p>
        </Card>
      </Link>

      <Link href="/journal/new" className="mt-5 inline-block border-b border-ink pb-0.5 text-[15px]">
        {t("journalLink")}
      </Link>
    </Screen>
  );
}

function Progress({ done, total }: { done: number; total: number }) {
  const amount = total === 0 ? 0 : done / total;
  return (
    <div className="mt-3 h-1 overflow-hidden rounded-full bg-line">
      <div className="h-full rounded-full bg-sage-deep" style={{ width: `${amount * 100}%` }} />
    </div>
  );
}
