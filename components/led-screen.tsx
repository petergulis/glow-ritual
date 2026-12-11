"use client";

import { BackLink, Card, Field, Notice, PrimaryButton, Screen, TextArea } from "@/components/ui";
import { getDb, isLedHidden, setLedHidden, type LedSession } from "@/lib/db";
import { useI18n } from "@/lib/i18n/context";
import { useEffect, useRef, useState } from "react";

function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function LedScreen() {
  const { t } = useI18n();
  const [minutes, setMinutes] = useState("");
  const [note, setNote] = useState("");
  const [durationMs, setDurationMs] = useState(0);
  const [remainingMs, setRemainingMs] = useState(0);
  const [runningSince, setRunningSince] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [left, setLeft] = useState(0);
  const [warning, setWarning] = useState(false);
  const [history, setHistory] = useState<LedSession[]>([]);
  const [hidden, setHidden] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const completedKey = useRef<string | null>(null);

  const running = runningSince !== null;

  useEffect(() => {
    isLedHidden()
      .then(setHidden)
      .catch(() => setStorageError(true));
    getDb()
      .sessions.orderBy("startedAt")
      .reverse()
      .limit(12)
      .toArray()
      .then(setHistory)
      .catch(() => setStorageError(true));
  }, []);

  useEffect(() => {
    if (!runningSince) return;
    const timer = window.setInterval(() => {
      const next = Math.max(0, remainingMs - (Date.now() - runningSince));
      setLeft(next);
      if (next > 0 || !startedAt || completedKey.current === startedAt) return;
      completedKey.current = startedAt;
      const finished: LedSession = {
        id: crypto.randomUUID(),
        startedAt,
        completedAt: new Date().toISOString(),
        durationSeconds: Math.round(durationMs / 1000),
        note: note.trim() || undefined,
      };
      setRunningSince(null);
      setRemainingMs(0);
      getDb()
        .sessions.put(finished)
        .then(() => setHistory((current) => [finished, ...current].slice(0, 12)))
        .catch(() => setStorageError(true));
    }, 250);
    return () => window.clearInterval(timer);
  }, [durationMs, note, remainingMs, runningSince, startedAt]);

  useEffect(() => {
    function onHide() {
      if (document.hidden && runningSince) setWarning(true);
    }
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [runningSince]);

  function start() {
    const value = Number(minutes);
    if (!Number.isInteger(value) || value < 1 || value > 30) return;
    const ms = value * 60 * 1000;
    setDurationMs(ms);
    setRemainingMs(ms);
    setLeft(ms);
    setRunningSince(Date.now());
    setStartedAt(new Date().toISOString());
    setWarning(false);
  }

  function pause() {
    if (!runningSince) return;
    const next = Math.max(0, remainingMs - (Date.now() - runningSince));
    setRemainingMs(next);
    setLeft(next);
    setRunningSince(null);
  }

  function resume() {
    if (remainingMs <= 0) return;
    setRunningSince(Date.now());
  }

  async function finish() {
    if (!startedAt) return;
    const elapsed = durationMs - (runningSince ? Math.max(0, remainingMs - (Date.now() - runningSince)) : remainingMs);
    const finished: LedSession = {
      id: crypto.randomUUID(),
      startedAt,
      completedAt: new Date().toISOString(),
      durationSeconds: Math.max(1, Math.round(elapsed / 1000)),
      note: note.trim() || undefined,
    };
    setRunningSince(null);
    setRemainingMs(0);
    setLeft(0);
    setStartedAt(null);
    await getDb().sessions.put(finished);
    setHistory((current) => [finished, ...current].slice(0, 12));
  }

  async function toggleHidden() {
    const next = !hidden;
    await setLedHidden(next);
    setHidden(next);
  }

  const active = Boolean(startedAt && (running || remainingMs > 0));

  return (
    <Screen>
      <BackLink href="/" label={t("back")} />
      <h1 className="mt-3 font-serif text-[1.7rem] font-medium">{t("ledPage")}</h1>
      <div className="mt-4 flex flex-col gap-3">
        <Notice>{t("ledSafety")}</Notice>
        <p className="text-sm leading-5">{t("ledEyes")}</p>
        <p className="text-sm leading-5 text-muted">{t("ledNotSafety")}</p>
        <p className="text-sm leading-5 text-muted">{t("ledBackground")}</p>
      </div>
      {hidden ? <p className="mt-4 text-sm">{t("ledHiddenBody")}</p> : null}
      {storageError ? <p className="mt-4 text-sm text-muted">{t("storageError")}</p> : null}
      <div className="mt-5">
        <Field label={t("minutes")}>
          <input
            inputMode="numeric"
            value={minutes}
            placeholder="1–30"
            onChange={(event) => setMinutes(event.target.value.replace(/\D/g, "").slice(0, 2))}
            className="min-h-11 w-full rounded-xl border border-line-strong bg-paper px-3 text-base"
          />
        </Field>
      </div>
      <p className="mt-6 text-center font-serif text-5xl tabular-nums">{active || durationMs ? formatClock(left) : "—"}</p>
      {warning ? <p className="mt-3 text-center text-sm text-muted">{t("ledBackground")}</p> : null}
      <div className="mt-5 flex flex-col gap-2">
        {!active ? (
          <PrimaryButton onClick={start} disabled={!Number.isInteger(Number(minutes)) || Number(minutes) < 1 || Number(minutes) > 30}>
            {t("start")}
          </PrimaryButton>
        ) : (
          <>
            <PrimaryButton onClick={running ? pause : resume}>{running ? t("pause") : t("resume")}</PrimaryButton>
            <button type="button" className="min-h-11 text-sm" onClick={() => void finish()}>
              {t("finish")}
            </button>
          </>
        )}
      </div>
      <div className="mt-4">
        <Field label={t("sessionNote")}>
          <TextArea value={note} onChange={(event) => setNote(event.target.value)} />
        </Field>
      </div>
      <button type="button" className="mt-4 min-h-11 text-sm text-muted" onClick={() => void toggleHidden()}>
        {hidden ? t("showLed") : t("hideLed")}
      </button>
      <h2 className="mt-8 font-serif text-lg">{t("history")}</h2>
      {history.length === 0 ? <p className="mt-2 text-sm text-muted">{t("historyEmpty")}</p> : null}
      <div className="mt-3 flex flex-col gap-2">
        {history.map((session) => (
          <Card key={session.id}>
            <p className="text-sm">{new Date(session.startedAt).toLocaleString()}</p>
            <p className="text-sm text-muted">
              {Math.max(1, Math.round(session.durationSeconds / 60))} {t("minutes").toLocaleLowerCase()}
            </p>
            {session.note ? <p className="mt-1 text-sm">{session.note}</p> : null}
          </Card>
        ))}
      </div>
    </Screen>
  );
}
