"use client";

import { BackLink, Card, Screen } from "@/components/ui";
import { stepsFor, type RoutineId } from "@/lib/config/routines";
import { disabledStepIds, getDb, setDisabledStepIds, type ProductRecord } from "@/lib/db";
import { useI18n } from "@/lib/i18n/context";
import { localDateKey } from "@/lib/utils/date";
import Link from "next/link";
import { useEffect, useState } from "react";

export function RoutineDay({ routine }: { routine: RoutineId }) {
  const { t, lang } = useI18n();
  const [disabled, setDisabled] = useState<string[]>([]);
  const [status, setStatus] = useState<Record<string, "done" | "skipped">>({});
  const [links, setLinks] = useState<Record<string, ProductRecord | undefined>>({});
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [showHidden, setShowHidden] = useState(false);
  const date = localDateKey();
  const steps = stepsFor(routine);

  async function reload() {
    const hidden = await disabledStepIds();
    const rows = await getDb().completions.where("date").equals(date).toArray();
    const next: Record<string, "done" | "skipped"> = {};
    for (const row of rows) next[row.stepId] = row.status;
    const allLinks = await getDb().links.toArray();
    const products = await getDb().products.toArray();
    const byId = new Map(products.map((product) => [product.id, product]));
    const mapped: Record<string, ProductRecord | undefined> = {};
    for (const link of allLinks) mapped[link.stepId] = byId.get(link.productId);
    setDisabled(hidden);
    setStatus(next);
    setLinks(mapped);
    setProducts(products);
  }

  useEffect(() => {
    let cancel = false;
    disabledStepIds()
      .then(async (hidden) => {
        if (cancel) return;
        const rows = await getDb().completions.where("date").equals(date).toArray();
        if (cancel) return;
        const next: Record<string, "done" | "skipped"> = {};
        for (const row of rows) next[row.stepId] = row.status;
        const allLinks = await getDb().links.toArray();
        const storedProducts = await getDb().products.toArray();
        const byId = new Map(storedProducts.map((product) => [product.id, product]));
        const mapped: Record<string, ProductRecord | undefined> = {};
        for (const link of allLinks) mapped[link.stepId] = byId.get(link.productId);
        if (cancel) return;
        setDisabled(hidden);
        setStatus(next);
        setLinks(mapped);
        setProducts(storedProducts);
      })
      .catch(() => undefined);
    return () => {
      cancel = true;
    };
  }, [date, routine]);

  async function setStep(stepId: string, next: "done" | "skipped" | "clear") {
    const id = `${date}:${stepId}`;
    if (next === "clear") await getDb().completions.delete(id);
    else {
      await getDb().completions.put({
        id,
        date,
        stepId,
        status: next,
        updatedAt: new Date().toISOString(),
      });
    }
    await reload();
  }

  async function linkProduct(stepId: string, productId: string) {
    if (!productId) await getDb().links.delete(stepId);
    else await getDb().links.put({ stepId, productId });
    await reload();
  }

  async function hide(stepId: string, hidden: boolean) {
    const next = hidden ? [...disabled, stepId] : disabled.filter((id) => id !== stepId);
    await setDisabledStepIds(next);
    await reload();
  }

  const visible = steps.filter((step) => !disabled.includes(step.id));
  const hiddenSteps = steps.filter((step) => disabled.includes(step.id));

  return (
    <Screen>
      <BackLink href="/routine" label={t("back")} />
      <h1 className="mt-3 font-serif text-[1.7rem] font-medium">
        {routine === "morning" ? t("morning") : t("evening")}
      </h1>
      <p className="mt-2 text-sm leading-5 text-muted">{t("routineIntro")}</p>
      <div className="mt-5 flex flex-col gap-3">
        {visible.map((step) => {
          const current = status[step.id];
          const product = links[step.id];
          return (
            <Card key={step.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif text-lg">{step.title[lang]}</h2>
                  <p className="mt-1 text-sm leading-5 text-muted">{step.instruction[lang]}</p>
                  {product ? (
                    <Link href={`/products/${product.id}`} className="mt-2 inline-block text-sm text-sage-deep">
                      {product.brand ? `${product.brand} · ` : ""}
                      {product.name}
                    </Link>
                  ) : null}
                  {products.length > 0 ? (
                    <label className="mt-3 block text-sm">
                      <span className="text-muted">{t("chooseProduct")}</span>
                      <select
                        className="mt-1 min-h-11 w-full rounded-xl border border-line-strong bg-paper px-2"
                        value={product?.id ?? ""}
                        onChange={(event) => void linkProduct(step.id, event.target.value)}
                      >
                        <option value="">{t("none")}</option>
                        {products.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={`min-h-11 rounded-full px-4 text-sm ${
                    current === "done" ? "bg-sage-deep text-paper" : "bg-sage text-ink"
                  }`}
                  onClick={() => setStep(step.id, current === "done" ? "clear" : "done")}
                >
                  {current === "done" ? t("stepClear") : t("stepDone")}
                </button>
                <button
                  type="button"
                  className="min-h-11 rounded-full border border-line-strong px-4 text-sm"
                  onClick={() => setStep(step.id, current === "skipped" ? "clear" : "skipped")}
                >
                  {current === "skipped" ? t("stepClear") : t("stepSkip")}
                </button>
                <button
                  type="button"
                  className="min-h-11 px-2 text-sm text-muted"
                  onClick={() => hide(step.id, true)}
                >
                  {t("hideStep")}
                </button>
              </div>
            </Card>
          );
        })}
      </div>
      {hiddenSteps.length > 0 ? (
        <div className="mt-6">
          <button type="button" className="text-sm text-muted" onClick={() => setShowHidden((v) => !v)}>
            {t("showHidden")} ({hiddenSteps.length})
          </button>
          {showHidden ? (
            <div className="mt-3 flex flex-col gap-2">
              <p className="text-sm text-muted">{t("hiddenSteps")}</p>
              {hiddenSteps.map((step) => (
                <button
                  key={step.id}
                  type="button"
                  className="min-h-11 text-left text-sm"
                  onClick={() => hide(step.id, false)}
                >
                  {step.title[lang]}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </Screen>
  );
}
