"use client";

import { BackLink, Field, Notice, PrimaryButton, Screen, TextArea } from "@/components/ui";
import { resizePhoto } from "@/lib/client/photos";
import { getDb, type JournalEntry } from "@/lib/db";
import { useI18n } from "@/lib/i18n/context";
import type { MessageKey } from "@/lib/i18n/sk";
import { localDateKey } from "@/lib/utils/date";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const FEELS: { id: string; key: MessageKey }[] = [
  { id: "comfortable", key: "feelComfortable" },
  { id: "dry", key: "feelDry" },
  { id: "oily", key: "feelOily" },
  { id: "tight", key: "feelTight" },
  { id: "sensitive", key: "feelSensitive" },
  { id: "other", key: "feelOther" },
];

const REDS: { id: "none" | "mild" | "noticeable"; key: MessageKey }[] = [
  { id: "none", key: "redNone" },
  { id: "mild", key: "redMild" },
  { id: "noticeable", key: "redNoticeable" },
];

const TAGS: { id: string; key: MessageKey }[] = [
  { id: "new", key: "tagNew" },
  { id: "led", key: "tagLed" },
  { id: "travel", key: "tagTravel" },
  { id: "stress", key: "tagStress" },
  { id: "sleep", key: "tagSleep" },
  { id: "weather", key: "tagWeather" },
  { id: "other", key: "tagOther" },
];

export function JournalEditor({ id }: { id?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [date, setDate] = useState(localDateKey());
  const [feel, setFeel] = useState("");
  const [redness, setRedness] = useState<JournalEntry["redness"]>();
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [photoIds, setPhotoIds] = useState<string[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [ready, setReady] = useState(!id);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!id) return;
    let urls: string[] = [];
    let cancel = false;
    (async () => {
      const entry = await getDb().journal.get(id);
      if (cancel) return;
      if (!entry) {
        setMissing(true);
        setReady(true);
        return;
      }
      setDate(entry.date);
      setFeel(entry.skinFeel ?? "");
      setRedness(entry.redness);
      setNotes(entry.notes ?? "");
      setTags(entry.tags);
      setPhotoIds(entry.photoIds);
      const photos = await getDb().photos.where("entryId").equals(id).toArray();
      urls = photos.map((photo) => URL.createObjectURL(photo.blob));
      if (!cancel) setPreviews(urls);
      setReady(true);
    })().catch(() => setMessage(t("storageError")));
    return () => {
      cancel = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [id, t]);

  function toggleTag(tag: string) {
    setTags((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]));
  }

  async function save() {
    const hasContent = Boolean(notes.trim() || feel || redness || tags.length || files.length || photoIds.length);
    if (!hasContent) return;
    const entryId = id ?? crypto.randomUUID();
    const now = new Date().toISOString();
    const nextPhotoIds = [...photoIds];
    let photoFailed = false;
    for (const file of files) {
      if (nextPhotoIds.length >= 3) break;
      try {
        const blob = await resizePhoto(file);
        const photoId = crypto.randomUUID();
        await getDb().photos.put({ id: photoId, entryId, blob, createdAt: now });
        nextPhotoIds.push(photoId);
      } catch {
        photoFailed = true;
      }
    }
    const existing = id ? await getDb().journal.get(id) : undefined;
    await getDb().journal.put({
      id: entryId,
      date,
      skinFeel: feel || undefined,
      redness,
      notes: notes.trim() || undefined,
      tags,
      photoIds: nextPhotoIds,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
    if (photoFailed) {
      setMessage(t("savedWithoutPhoto"));
      setFiles([]);
      return;
    }
    router.push("/journal");
  }

  async function remove() {
    if (!id) return;
    const photos = await getDb().photos.where("entryId").equals(id).toArray();
    await Promise.all(photos.map((photo) => getDb().photos.delete(photo.id)));
    await getDb().journal.delete(id);
    router.push("/journal");
  }

  if (missing) {
    return (
      <Screen>
        <BackLink href="/journal" label={t("back")} />
        <p className="mt-4">{t("notFound")}</p>
      </Screen>
    );
  }

  if (!ready) {
    return (
      <Screen>
        <p className="text-sm text-muted">{t("loading")}</p>
      </Screen>
    );
  }

  return (
    <Screen>
      <BackLink href="/journal" label={t("back")} />
      <h1 className="mt-3 font-serif text-[1.7rem] font-medium">{id ? t("journal") : t("newNote")}</h1>
      <p className="mt-2 text-sm text-muted">{t("privacyJournal")}</p>
      <div className="mt-5 flex flex-col gap-4">
        <Field label={t("journal")}>
          <TextInputDate value={date} onChange={setDate} />
        </Field>
        <div>
          <p className="mb-2 text-xs tracking-[0.08em] text-muted uppercase">{t("skinFeel")}</p>
          <div className="flex flex-wrap gap-2">
            {FEELS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`min-h-11 rounded-full px-3 text-sm ${feel === item.id ? "bg-sage text-ink" : "border border-line-strong"}`}
                onClick={() => setFeel(feel === item.id ? "" : item.id)}
              >
                {t(item.key)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs tracking-[0.08em] text-muted uppercase">{t("redness")}</p>
          <div className="flex flex-wrap gap-2">
            {REDS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`min-h-11 rounded-full px-3 text-sm ${redness === item.id ? "bg-sage text-ink" : "border border-line-strong"}`}
                onClick={() => setRedness(redness === item.id ? undefined : item.id)}
              >
                {t(item.key)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs tracking-[0.08em] text-muted uppercase">{t("tagsLabel")}</p>
          <div className="flex flex-wrap gap-2">
            {TAGS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`min-h-11 rounded-full px-3 text-sm ${tags.includes(item.id) ? "bg-rose text-ink" : "border border-line-strong"}`}
                onClick={() => toggleTag(item.id)}
              >
                {t(item.key)}
              </button>
            ))}
          </div>
        </div>
        <Field label={t("freeNote")}>
          <TextArea value={notes} onChange={(event) => setNotes(event.target.value)} />
        </Field>
        <div>
          <p className="text-xs tracking-[0.08em] text-muted uppercase">{t("photos")}</p>
          <p className="mt-1 text-sm text-muted">{t("photoLimit")}</p>
          {previews.length > 0 ? (
            <div className="mt-2 grid grid-cols-3 gap-2">
              {previews.map((src) => (
                // Local object URLs from IndexedDB blobs.
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" className="h-24 w-full rounded-xl object-cover" />
              ))}
            </div>
          ) : null}
          <input
            className="mt-3 block w-full text-sm"
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => {
              const picked = [...(event.target.files ?? [])].slice(0, Math.max(0, 3 - photoIds.length));
              setFiles(picked);
            }}
          />
        </div>
        {message ? <Notice>{message}</Notice> : null}
        <PrimaryButton onClick={() => void save()}>{t("saveEntry")}</PrimaryButton>
        {id ? (
          confirm ? (
            <div className="flex gap-2">
              <button type="button" className="min-h-11 flex-1 text-sm text-rose-deep" onClick={() => void remove()}>
                {t("confirmSave")}
              </button>
              <button type="button" className="min-h-11 flex-1 text-sm" onClick={() => setConfirm(false)}>
                {t("cancel")}
              </button>
            </div>
          ) : (
            <button type="button" className="min-h-11 text-sm text-rose-deep" onClick={() => setConfirm(true)}>
              {t("deleteEntry")}
            </button>
          )
        ) : null}
      </div>
    </Screen>
  );
}

function TextInputDate({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <input
      type="date"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="min-h-11 w-full rounded-xl border border-line-strong bg-paper px-3 text-base"
    />
  );
}
