"use client";

import { Card, Screen } from "@/components/ui";
import { getDb, type JournalEntry } from "@/lib/db";
import { useI18n } from "@/lib/i18n/context";
import Link from "next/link";
import { useEffect, useState } from "react";

export function JournalList() {
  const { t } = useI18n();
  const [entries, setEntries] = useState<JournalEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getDb()
      .journal.orderBy("createdAt")
      .reverse()
      .toArray()
      .then(setEntries)
      .catch(() => setFailed(true));
  }, []);

  return (
    <Screen>
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-serif text-[1.7rem] font-medium">{t("journal")}</h1>
        <Link href="/journal/new" className="mb-1 text-sm text-sage-deep">
          {t("newNote")}
        </Link>
      </div>
      <p className="mt-2 text-sm text-muted">{t("privacyJournal")}</p>
      {failed ? <p className="mt-4 text-sm text-muted">{t("storageError")}</p> : null}
      {entries && entries.length === 0 ? <p className="mt-6">{t("journalEmpty")}</p> : null}
      <div className="mt-5 flex flex-col gap-3">
        {entries?.map((entry) => (
          <Link key={entry.id} href={`/journal/${entry.id}`}>
            <Card>
              <p className="text-sm text-muted">{entry.date}</p>
              <p className="mt-1 line-clamp-2">{entry.notes || t("freeNote")}</p>
            </Card>
          </Link>
        ))}
      </div>
    </Screen>
  );
}
