"use client";

import { IngredientsCrop } from "@/components/ingredients-crop";
import { BackLink, Field, Notice, PrimaryButton, QuietButton, Screen, TextArea, TextInput } from "@/components/ui";
import { getDb, type IngredientsSource, type ProductRecord, type ProductSource } from "@/lib/db";
import { useI18n } from "@/lib/i18n/context";
import { hasFragranceCaution, type NormalizedProduct } from "@/lib/products/normalize";
import { disposeIngredientsOcr, recognizeIngredients } from "@/lib/products/ocr-ingredients";
import type { NormalizedCrop } from "@/lib/products/ocr-preprocess";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type ManualDraft = {
  code: string;
  name: string;
  brand: string;
  image?: string;
  categories?: string;
  ingredientsText: string;
  catalogName?: string;
  catalogBrand?: string;
  baseSource: ProductSource;
  ingredientsSource: IngredientsSource;
};

function emptyDraft(partial?: Partial<ManualDraft>): ManualDraft {
  return {
    code: "",
    name: "",
    brand: "",
    ingredientsText: "",
    baseSource: "label",
    ingredientsSource: "none",
    ...partial,
  };
}

export function ProductAdd() {
  const { t } = useI18n();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const [results, setResults] = useState<NormalizedProduct[]>([]);
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);
  const [manual, setManual] = useState(false);
  const [draft, setDraft] = useState<ManualDraft>(emptyDraft());
  const [busy, setBusy] = useState(false);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrNote, setOcrNote] = useState("");
  const [cropFile, setCropFile] = useState<File | null>(null);

  useEffect(() => {
    return () => {
      void disposeIngredientsOcr();
    };
  }, []);

  useEffect(() => {
    if (!scanning) return;
    let stopped = false;
    let controls: { stop: () => void } | null = null;
    (async () => {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();
        const video = videoRef.current;
        if (!video || stopped) return;
        controls = await reader.decodeFromConstraints(
          { video: { facingMode: "environment" } },
          video,
          (result) => {
            const text = result?.getText()?.replace(/\D/g, "") ?? "";
            if (!text || stopped) return;
            stopped = true;
            controls?.stop();
            setScanning(false);
            setCode(text);
            void lookupCode(text);
          },
        );
      } catch {
        if (!stopped) {
          setScanning(false);
          setError(t("cameraError"));
        }
      }
    })();
    return () => {
      stopped = true;
      controls?.stop();
    };
    // lookupCode is recreated each render; the scan session only starts when scanning flips on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning]);

  function openManual(next: Partial<ManualDraft>, notice?: string) {
    setManual(true);
    setDraft((prev) => emptyDraft({ ...prev, ...next }));
    setResults([]);
    setError(notice ?? "");
    setOcrNote("");
  }

  async function saveRecord(record: ProductRecord) {
    await getDb().products.put(record);
    router.push(`/products/${record.id}`);
  }

  async function saveCatalogHit(hit: NormalizedProduct) {
    const name = hit.name || hit.brand;
    if (!name) {
      openManual(
        {
          code: hit.code,
          name: "",
          brand: hit.brand,
          image: hit.image,
          categories: hit.categories,
          baseSource: "label",
          ingredientsSource: "none",
        },
        t("requiredName"),
      );
      return;
    }
    if (!hit.hasIngredients) {
      openManual(
        {
          code: hit.code,
          name,
          brand: hit.name ? hit.brand : "",
          image: hit.image,
          categories: hit.categories,
          catalogName: name,
          catalogBrand: hit.name ? hit.brand : "",
          baseSource: "mixed",
          ingredientsSource: "none",
        },
        t("missingIngredients"),
      );
      return;
    }
    await saveRecord({
      id: crypto.randomUUID(),
      barcode: hit.code || undefined,
      name,
      brand: hit.name ? hit.brand : "",
      image: hit.image,
      ingredientsText: hit.ingredientsText,
      categories: hit.categories,
      verificationStatus: "to-confirm",
      fragranceCaution: hit.fragranceCaution,
      addedAt: new Date().toISOString(),
      source: "open-beauty-facts",
      ingredientsSource: "catalog",
    });
  }

  async function lookupCode(value: string) {
    const digits = value.replace(/\D/g, "");
    setError("");
    setManual(false);
    setBusy(true);
    try {
      const response = await fetch(`/api/products/barcode/${encodeURIComponent(digits)}`);
      if (response.status === 404) {
        setCode(digits);
        openManual(
          {
            code: digits,
            name: "",
            brand: "",
            ingredientsText: "",
            baseSource: "label",
            ingredientsSource: "none",
          },
          t("notFound"),
        );
        return;
      }
      if (!response.ok) {
        setError(t("searchFailed"));
        return;
      }
      const data = (await response.json()) as { product: NormalizedProduct };
      await saveCatalogHit(data.product);
    } catch {
      setError(t("searchFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function search() {
    setError("");
    setManual(false);
    setBusy(true);
    try {
      const response = await fetch(`/api/products/search?q=${encodeURIComponent(query.trim())}`);
      if (!response.ok) {
        setError(t("searchFailed"));
        setResults([]);
        return;
      }
      const data = (await response.json()) as { products: NormalizedProduct[] };
      setResults(data.products);
      if (data.products.length === 0) {
        openManual(
          {
            code: code.replace(/\D/g, ""),
            name: query.trim(),
            brand: "",
            ingredientsText: "",
            baseSource: "label",
            ingredientsSource: "none",
          },
          t("searchNotFound"),
        );
      }
    } catch {
      setError(t("searchFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function runOcr(file: File, crop: NormalizedCrop) {
    setOcrBusy(true);
    setOcrNote("");
    setError("");
    try {
      const result = await recognizeIngredients(file, crop);
      if (!result.text) {
        setError(t("ocrEmpty"));
        return;
      }
      setDraft((prev) => ({
        ...prev,
        ingredientsText: result.text,
        ingredientsSource: "label-ocr",
      }));
      setCropFile(null);
      setOcrNote(t("ocrHint"));
    } catch {
      setError(t("ocrFailed"));
    } finally {
      setOcrBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function saveManual() {
    const name = draft.name.trim();
    if (!name) {
      setError(t("requiredName"));
      return;
    }
    const ingredients = draft.ingredientsText.trim();
    let ingredientsSource: IngredientsSource = draft.ingredientsSource;
    if (!ingredients) ingredientsSource = "none";
    else if (ingredientsSource === "none") ingredientsSource = "label-typed";

    const fromCatalog = draft.baseSource === "mixed" || draft.baseSource === "open-beauty-facts";
    const source: ProductSource = fromCatalog
      ? ingredients && ingredientsSource !== "catalog"
        ? "mixed"
        : "open-beauty-facts"
      : "label";

    await saveRecord({
      id: crypto.randomUUID(),
      barcode: draft.code.replace(/\D/g, "") || undefined,
      name,
      brand: draft.brand.trim(),
      image: draft.image,
      ingredientsText: ingredients || undefined,
      categories: draft.categories,
      verificationStatus: "to-confirm",
      fragranceCaution: hasFragranceCaution(ingredients || undefined),
      addedAt: new Date().toISOString(),
      source,
      ingredientsSource,
    });
  }

  return (
    <Screen>
      <BackLink href="/products" label={t("back")} />
      <h1 className="mt-3 font-serif text-[1.7rem] font-medium">{t("addProduct")}</h1>
      <form
        className="mt-5 flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void search();
        }}
      >
        <Field label={t("searchName")}>
          <TextInput
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </Field>
        <PrimaryButton type="submit" disabled={busy || query.trim().length < 2}>
          {t("search")}
        </PrimaryButton>
      </form>
      <p className="mt-4 text-center text-xs tracking-[0.14em] text-muted uppercase">{t("or")}</p>
      <form
        className="mt-4 flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void lookupCode(code);
        }}
      >
        <Field label={t("barcode")}>
          <TextInput
            type="text"
            inputMode="numeric"
            enterKeyHint="go"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </Field>
        <PrimaryButton type="submit" disabled={busy || code.replace(/\D/g, "").length < 6}>
          {t("findCode")}
        </PrimaryButton>
        <button
          type="button"
          className="min-h-11 text-sm text-sage-deep"
          onClick={() => setScanning((value) => !value)}
        >
          {scanning ? t("stopScan") : t("scan")}
        </button>
      </form>
      {scanning ? (
        <div className="mt-3">
          <video ref={videoRef} className="w-full rounded-2xl bg-ink" muted playsInline />
          <p className="mt-2 text-sm text-muted">{t("scanHint")}</p>
        </div>
      ) : null}
      <button
        type="button"
        className="mt-4 min-h-11 text-sm text-sage-deep"
        onClick={() =>
          openManual({
            code: code.replace(/\D/g, ""),
            name: "",
            brand: "",
            ingredientsText: "",
            baseSource: "label",
            ingredientsSource: "none",
          })
        }
      >
        {t("enterFromLabel")}
      </button>
      {error ? (
        <div className="mt-4">
          <Notice>{error}</Notice>
        </div>
      ) : null}
      {results.length > 0 ? (
        <div className="mt-5 flex flex-col gap-3">
          <h2 className="font-serif text-lg">{t("results")}</h2>
          {results.map((hit) => (
            <button
              key={`${hit.code}-${hit.name}`}
              type="button"
              className="rounded-2xl border border-line-strong bg-paper px-4 py-3 text-left"
              onClick={() => void saveCatalogHit(hit)}
            >
              <p className="text-[10px] tracking-[0.12em] text-rose-deep uppercase">{t("toConfirm")}</p>
              <p className="mt-1 font-serif text-lg">{hit.name || hit.brand}</p>
              <p className="text-sm text-muted">{hit.brand}</p>
              <p className="mt-1 text-xs text-muted">
                {hit.hasIngredients ? t("hasIngredients") : t("noIngredientsBadge")}
              </p>
              <p className="mt-2 text-sm text-sage-deep">
                {hit.hasIngredients ? t("saveToMine") : t("addAndFillIngredients")}
              </p>
            </button>
          ))}
        </div>
      ) : null}
      {manual ? (
        <form
          className="mt-5 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void saveManual();
          }}
        >
          <h2 className="font-serif text-lg">{t("labelEntry")}</h2>
          <Field label={t("nameFromPack")}>
            <TextInput
              type="text"
              inputMode="text"
              enterKeyHint="next"
              autoCapitalize="words"
              value={draft.name}
              onChange={(event) => setDraft((prev) => ({ ...prev, name: event.target.value }))}
            />
          </Field>
          <Field label={t("brandOptional")}>
            <TextInput
              type="text"
              inputMode="text"
              enterKeyHint="next"
              autoCapitalize="words"
              value={draft.brand}
              onChange={(event) => setDraft((prev) => ({ ...prev, brand: event.target.value }))}
            />
          </Field>
          <Field label={t("ingredients")}>
            <TextArea
              inputMode="text"
              enterKeyHint="done"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              value={draft.ingredientsText}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  ingredientsText: event.target.value,
                  ingredientsSource:
                    prev.ingredientsSource === "label-ocr" ? "label-ocr" : "label-typed",
                }))
              }
              placeholder={t("ingredientsPlaceholder")}
            />
          </Field>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                setError("");
                setOcrNote("");
                setCropFile(file);
              }
              if (fileRef.current) fileRef.current.value = "";
            }}
          />
          {!cropFile ? (
            <QuietButton
              type="button"
              onClick={() => {
                if (!ocrBusy) fileRef.current?.click();
              }}
            >
              {ocrBusy ? t("ocrWorking") : t("scanIngredients")}
            </QuietButton>
          ) : (
            <IngredientsCrop
              file={cropFile}
              busy={ocrBusy}
              title={t("cropIngredientsTitle")}
              hint={t("cropIngredientsHint")}
              confirmLabel={ocrBusy ? t("ocrWorking") : t("readIngredients")}
              cancelLabel={t("cancel")}
              onCancel={() => setCropFile(null)}
              onConfirm={(crop) => void runOcr(cropFile, crop)}
            />
          )}
          {ocrNote ? <p className="text-sm text-muted">{ocrNote}</p> : null}
          <p className="text-sm leading-5 text-muted">{t("ocrPrivacy")}</p>
          <p className="text-sm leading-5 text-muted">{t("ocrFocusHint")}</p>
          {draft.ingredientsText && hasFragranceCaution(draft.ingredientsText) ? (
            <p className="text-sm leading-5">{t("fragranceCaution")}</p>
          ) : null}
          <PrimaryButton type="submit" disabled={ocrBusy}>
            {t("saveUnknown")}
          </PrimaryButton>
        </form>
      ) : null}
    </Screen>
  );
}
