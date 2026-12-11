"use client";

import { BackLink, Card, Field, Notice, Screen, TextArea } from "@/components/ui";
import { ROUTINE_STEPS } from "@/lib/config/routines";
import { getDb, type ProductRecord } from "@/lib/db";
import { useI18n } from "@/lib/i18n/context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function ProductDetail({ id }: { id: string }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [product, setProduct] = useState<ProductRecord | null>(null);
  const [note, setNote] = useState("");
  const [linked, setLinked] = useState("");
  const [missing, setMissing] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancel = false;
    (async () => {
      const row = await getDb().products.get(id);
      if (cancel) return;
      if (!row) {
        setMissing(true);
        return;
      }
      setProduct(row);
      setNote(row.personalNote ?? "");
      const links = await getDb().links.where("productId").equals(id).toArray();
      setLinked(links[0]?.stepId ?? "");
    })().catch(() => setMissing(true));
    return () => {
      cancel = true;
    };
  }, [id]);

  async function saveNote() {
    if (!product) return;
    const next = { ...product, personalNote: note.trim() || undefined };
    await getDb().products.put(next);
    setProduct(next);
    setMessage(t("noteSaved"));
  }

  async function linkStep(stepId: string) {
    const db = getDb();
    const existing = await db.links.where("productId").equals(id).toArray();
    await Promise.all(existing.map((row) => db.links.delete(row.stepId)));
    if (stepId) {
      await db.links.put({ stepId, productId: id });
      setMessage(t("addedToRoutine"));
    }
    setLinked(stepId);
  }

  async function remove() {
    const db = getDb();
    const existing = await db.links.where("productId").equals(id).toArray();
    await Promise.all(existing.map((row) => db.links.delete(row.stepId)));
    await db.products.delete(id);
    router.push("/products");
  }

  if (missing) {
    return (
      <Screen>
        <BackLink href="/products" label={t("back")} />
        <p className="mt-4">{t("notFound")}</p>
      </Screen>
    );
  }

  if (!product) {
    return (
      <Screen>
        <p className="text-sm text-muted">{t("loading")}</p>
      </Screen>
    );
  }

  return (
    <Screen>
      <BackLink href="/products" label={t("back")} />
      <p className="mt-4 text-[10px] tracking-[0.12em] text-rose-deep uppercase">{t("toConfirm")}</p>
      <h1 className="mt-2 font-serif text-[1.7rem] leading-tight font-medium">{product.name}</h1>
      {product.brand ? <p className="mt-1 text-muted">{product.brand}</p> : null}
      {product.image ? (
        // Remote catalog images vary by host and are not part of the app shell.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.image} alt="" className="mt-4 h-40 w-full rounded-2xl object-contain bg-paper" />
      ) : null}
      <div className="mt-4">
        <Notice>
          {product.source === "label"
            ? t("sourceLabel")
            : product.source === "mixed"
              ? t("sourceMixed")
              : t("sourceObf")}
        </Notice>
      </div>
      {product.ingredientsSource === "label-ocr" ? (
        <p className="mt-3 text-sm leading-5 text-muted">{t("ingredientsFromOcr")}</p>
      ) : null}
      {product.fragranceCaution ? (
        <p className="mt-3 text-sm leading-5">{t("fragranceCaution")}</p>
      ) : null}
      <Card className="mt-4">
        <h2 className="font-serif text-lg">{t("ingredients")}</h2>
        <p className="mt-2 text-sm leading-5">
          {product.ingredientsText || t("noIngredients")}
        </p>
        <p className="mt-3 text-sm leading-5 text-muted">{t("noHowTo")}</p>
        <p className="mt-3 text-sm leading-5 text-muted">{t("cautionGeneral")}</p>
      </Card>
      <div className="mt-4">
        <Field label={t("addToRoutine")}>
          <select
            className="min-h-11 w-full rounded-xl border border-line-strong bg-paper px-3 text-base"
            value={linked}
            onChange={(event) => void linkStep(event.target.value)}
          >
            <option value="">{t("none")}</option>
            {ROUTINE_STEPS.map((step) => (
              <option key={step.id} value={step.id}>
                {step.routine === "morning" ? t("useMorning") : t("useEvening")} · {step.title[lang]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="mt-4">
        <Field label={t("personalNote")}>
          <TextArea value={note} onChange={(event) => setNote(event.target.value)} />
        </Field>
        <button type="button" className="mt-2 min-h-11 text-sm text-sage-deep" onClick={() => void saveNote()}>
          {t("saveEntry")}
        </button>
        {message ? <p className="text-sm text-muted">{message}</p> : null}
      </div>
      <button type="button" className="mt-6 min-h-11 text-sm text-rose-deep" onClick={() => void remove()}>
        {t("removeProduct")}
      </button>
    </Screen>
  );
}
