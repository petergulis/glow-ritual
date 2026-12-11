"use client";

import { BackLink, Field, Notice, PrimaryButton, Screen, TextArea } from "@/components/ui";
import { isIosDevice, isStandaloneDisplay, urlBase64ToUint8Array } from "@/lib/client/platform";
import { DEFAULT_REMINDERS, notifyStore, readStored, STORAGE, subscribeStore, type ReminderDraft } from "@/lib/client/storage";
import { APP } from "@/lib/config/app-config";
import { getDb, isLedHidden, setLedHidden } from "@/lib/db";
import { useI18n } from "@/lib/i18n/context";
import type { MessageKey } from "@/lib/i18n/sk";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

const DAYS: { id: number; key: MessageKey }[] = [
  { id: 1, key: "dayMon" },
  { id: 2, key: "dayTue" },
  { id: 3, key: "dayWed" },
  { id: 4, key: "dayThu" },
  { id: 5, key: "dayFri" },
  { id: 6, key: "daySat" },
  { id: 0, key: "daySun" },
];

function parseDraft(raw: string): ReminderDraft {
  if (!raw || raw === "\0") return DEFAULT_REMINDERS;
  try {
    return { ...DEFAULT_REMINDERS, ...(JSON.parse(raw) as ReminderDraft) };
  } catch {
    return DEFAULT_REMINDERS;
  }
}

export function SettingsScreen() {
  const { t, lang, setLang, dedication, setDedication } = useI18n();
  const [override, setOverride] = useState<string | null>(null);
  const reminderRaw = useSyncExternalStore(subscribeStore, () => readStored(STORAGE.reminders), () => "\0");
  const endpointRaw = useSyncExternalStore(subscribeStore, () => readStored(STORAGE.pushEndpoint), () => "\0");
  const draft = useMemo(() => parseDraft(reminderRaw), [reminderRaw]);
  const text = override ?? dedication;
  const subscribed = endpointRaw.length > 0 && endpointRaw !== "\0";
  const [hidden, setHidden] = useState(false);
  const [status, setStatus] = useState("");
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    isLedHidden()
      .then(setHidden)
      .catch(() => setStatus(t("storageError")));
  }, [t]);

  function saveDraft(next: ReminderDraft) {
    localStorage.setItem(STORAGE.reminders, JSON.stringify(next));
    notifyStore();
  }

  async function pushUpsert(next: ReminderDraft, nextLang: "sk" | "en") {
    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    if (!existing) return true;
    const response = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription: existing.toJSON(), reminders: next, lang: nextLang }),
    });
    if (response.status === 503) {
      await existing.unsubscribe();
      localStorage.removeItem(STORAGE.pushEndpoint);
      notifyStore();
      setStatus(t("unconfigured"));
      return false;
    }
    return response.ok;
  }

  async function enable() {
    setStatus("");
    if (isIosDevice() && !isStandaloneDisplay()) {
      setStatus(t("needsInstall"));
      return;
    }
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || typeof Notification === "undefined") {
      setStatus(t("unsupported"));
      return;
    }
    if (Notification.permission === "denied") {
      setStatus(t("denied"));
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setStatus(t("denied"));
      return;
    }
    const keyResponse = await fetch("/api/push/public-key");
    if (!keyResponse.ok) {
      setStatus(t("unconfigured"));
      return;
    }
    const { publicKey } = (await keyResponse.json()) as { publicKey: string };
    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }
    const next = {
      ...draft,
      morningEnabled: draft.morningEnabled,
      eveningEnabled: draft.eveningEnabled,
      ledEnabled: draft.ledEnabled,
    };
    const anyOn = next.morningEnabled || next.eveningEnabled || next.ledEnabled;
    const enabled = anyOn
      ? next
      : { ...next, morningEnabled: true, eveningEnabled: true };
    const response = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription: subscription.toJSON(), reminders: enabled, lang }),
    });
    if (!response.ok) {
      await subscription.unsubscribe();
      localStorage.removeItem(STORAGE.pushEndpoint);
      notifyStore();
      setStatus(t("unconfigured"));
      return;
    }
    saveDraft(enabled);
    localStorage.setItem(STORAGE.pushEndpoint, subscription.endpoint);
    notifyStore();
    setStatus(t("remindersOn"));
  }

  async function disable() {
    const endpoint = localStorage.getItem(STORAGE.pushEndpoint);
    if (endpoint) {
      await fetch("/api/push/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint }),
      });
    }
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      await existing?.unsubscribe();
    }
    localStorage.removeItem(STORAGE.pushEndpoint);
    notifyStore();
    const next = { ...draft, morningEnabled: false, eveningEnabled: false, ledEnabled: false };
    saveDraft(next);
    setStatus(t("remindersOff"));
  }

  async function saveTimes() {
    saveDraft(draft);
    if (!localStorage.getItem(STORAGE.pushEndpoint)) {
      setStatus(t("timesLocal"));
      return;
    }
    const ok = await pushUpsert(draft, lang);
    if (ok) setStatus(t("saved"));
  }

  async function changeLang(next: "sk" | "en") {
    setLang(next);
    if (localStorage.getItem(STORAGE.pushEndpoint)) await pushUpsert(draft, next);
  }

  async function wipeJournal() {
    const photos = await getDb().photos.toArray();
    await Promise.all(photos.map((photo) => getDb().photos.delete(photo.id)));
    await getDb().journal.clear();
    setConfirm(false);
    setStatus(t("saved"));
  }

  return (
    <Screen>
      <BackLink href="/" label={t("back")} />
      <h1 className="mt-3 font-serif text-[1.7rem] font-medium">{t("settings")}</h1>

      <section className="mt-6">
        <Field label={t("editDedication")}>
          <TextArea value={text} onChange={(event) => setOverride(event.target.value)} />
        </Field>
        <button
          type="button"
          className="mt-2 min-h-11 text-sm text-sage-deep"
          onClick={() => {
            setDedication(text);
            setOverride(null);
            setStatus(t("saved"));
          }}
        >
          {t("saveDedication")}
        </button>
      </section>

      <section className="mt-6">
        <p className="text-xs tracking-[0.08em] text-muted uppercase">{t("language")}</p>
        <div className="mt-2 flex gap-2">
          <button type="button" className={`min-h-11 rounded-full px-4 text-sm ${lang === "sk" ? "bg-sage" : "border border-line-strong"}`} onClick={() => void changeLang("sk")}>
            {t("langSk")}
          </button>
          <button type="button" className={`min-h-11 rounded-full px-4 text-sm ${lang === "en" ? "bg-sage" : "border border-line-strong"}`} onClick={() => void changeLang("en")}>
            {t("langEn")}
          </button>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-lg">{t("reminders")}</h2>
        <p className="mt-2 text-sm leading-5 text-muted">{t("reminderBestEffort")}</p>
        <div className="mt-4 flex flex-col gap-3">
          <TimeRow
            label={t("morningTime")}
            enabled={draft.morningEnabled}
            time={draft.morningTime}
            onEnabled={(morningEnabled) => saveDraft({ ...draft, morningEnabled })}
            onTime={(morningTime) => saveDraft({ ...draft, morningTime })}
          />
          <TimeRow
            label={t("eveningTime")}
            enabled={draft.eveningEnabled}
            time={draft.eveningTime}
            onEnabled={(eveningEnabled) => saveDraft({ ...draft, eveningEnabled })}
            onTime={(eveningTime) => saveDraft({ ...draft, eveningTime })}
          />
          <TimeRow
            label={t("ledTime")}
            enabled={draft.ledEnabled}
            time={draft.ledTime}
            onEnabled={(ledEnabled) => saveDraft({ ...draft, ledEnabled })}
            onTime={(ledTime) => saveDraft({ ...draft, ledTime })}
          />
        </div>
        <p className="mt-4 text-xs tracking-[0.08em] text-muted uppercase">{t("ledDays")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {DAYS.map((day) => {
            const on = draft.ledDays.includes(day.id);
            return (
              <button
                key={day.id}
                type="button"
                className={`min-h-11 min-w-11 rounded-full px-3 text-sm ${on ? "bg-sage" : "border border-line-strong"}`}
                onClick={() => {
                  const ledDays = on ? draft.ledDays.filter((item) => item !== day.id) : [...draft.ledDays, day.id];
                  saveDraft({ ...draft, ledDays });
                }}
              >
                {t(day.key)}
              </button>
            );
          })}
        </div>
        <div className="mt-4">
          <PrimaryButton onClick={() => void saveTimes()}>{t("saveTimes")}</PrimaryButton>
        </div>
        <div className="mt-3">
          {subscribed ? (
            <button type="button" className="min-h-11 w-full text-sm" onClick={() => void disable()}>
              {t("disableReminders")}
            </button>
          ) : (
            <button type="button" className="min-h-11 w-full rounded-full border border-line-strong text-sm" onClick={() => void enable()}>
              {t("enableReminders")}
            </button>
          )}
        </div>
        <p className="mt-2 text-sm text-muted">{subscribed ? t("remindersOn") : t("timesLocal")}</p>
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-lg">{t("led")}</h2>
        <p className="mt-2 text-sm leading-5">{hidden ? t("ledHiddenBody") : t("showLed")}</p>
        <button
          type="button"
          className="mt-2 min-h-11 text-sm text-sage-deep"
          onClick={() => {
            const next = !hidden;
            setLedHidden(next).then(() => setHidden(next));
          }}
        >
          {hidden ? t("showLed") : t("hideLed")}
        </button>
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-lg">{t("privacy")}</h2>
        <p className="mt-2 text-sm leading-6">{t("privacyBody")}</p>
        <p className="mt-2 text-sm leading-6 text-muted">{t("deleteDataBody")}</p>
        {confirm ? (
          <div className="mt-3 flex gap-2">
            <button type="button" className="min-h-11 flex-1 text-sm text-rose-deep" onClick={() => void wipeJournal()}>
              {t("confirmSave")}
            </button>
            <button type="button" className="min-h-11 flex-1 text-sm" onClick={() => setConfirm(false)}>
              {t("cancel")}
            </button>
          </div>
        ) : (
          <button type="button" className="mt-3 min-h-11 text-sm text-rose-deep" onClick={() => setConfirm(true)}>
            {t("deleteAll")}
          </button>
        )}
      </section>

      <section className="mt-8">
        <Link href="/install" className="text-[15px] underline-offset-4">
          {t("install")}
        </Link>
        <h2 className="mt-6 font-serif text-lg">{t("about")}</h2>
        <p className="mt-2 text-sm text-muted">{t("version", { version: APP.version })}</p>
      </section>

      {status ? (
        <div className="mt-6">
          <Notice>{status}</Notice>
        </div>
      ) : null}
    </Screen>
  );
}

function TimeRow({
  label,
  enabled,
  time,
  onEnabled,
  onTime,
}: {
  label: string;
  enabled: boolean;
  time: string;
  onEnabled: (value: boolean) => void;
  onTime: (value: string) => void;
}) {
  return (
    <label className="flex min-h-11 items-center justify-between gap-3">
      <span className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={enabled} onChange={(event) => onEnabled(event.target.checked)} />
        {label}
      </span>
      <input
        type="time"
        value={time}
        onChange={(event) => onTime(event.target.value)}
        className="min-h-11 rounded-xl border border-line-strong bg-paper px-2"
      />
    </label>
  );
}
