"use client";

import { BackLink, Field, Notice, PrimaryButton, Screen, TextInput } from "@/components/ui";
import { getDb, type ProductRecord } from "@/lib/db";
import { useI18n } from "@/lib/i18n/context";
import type { NormalizedProduct } from "@/lib/products/normalize";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

function toRecord(hit: NormalizedProduct, source: ProductRecord["source"]): ProductRecord {
  return {
    id: crypto.randomUUID(),
    barcode: hit.code || undefined,
    name: hit.name || hit.brand,
    brand: hit.name ? hit.brand : "",
    image: hit.image,
    ingredientsText: source === "label" ? undefined : hit.ingredientsText,
    categories: source === "label" ? undefined : hit.categories,
    verificationStatus: "to-confirm",
    fragranceCaution: source === "label" ? false : hit.fragranceCaution,
    addedAt: new Date().toISOString(),
    source,
  };
}

export function ProductAdd() {
  const { t } = useI18n();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const [results, setResults] = useState<NormalizedProduct[]>([]);
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);
  const [manual, setManual] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualBrand, setManualBrand] = useState("");
  const [busy, setBusy] = useState(false);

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

  async function saveHit(hit: NormalizedProduct, source: ProductRecord["source"]) {
    const name = hit.name || hit.brand;
    if (!name) {
      setManual(true);
      setCode(hit.code);
      setError(t("requiredName"));
      return;
    }
    const record = toRecord({ ...hit, name }, source);
    await getDb().products.put(record);
    router.push(`/products/${record.id}`);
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
        setManual(true);
        setError(t("notFound"));
        return;
      }
      if (!response.ok) {
        setError(t("searchFailed"));
        return;
      }
      const data = (await response.json()) as { product: NormalizedProduct };
      await saveHit(data.product, "open-beauty-facts");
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
      if (data.products.length === 0) setError(t("notFound"));
    } catch {
      setError(t("searchFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function saveManual() {
    const name = manualName.trim();
    if (!name) {
      setError(t("requiredName"));
      return;
    }
    await saveHit(
      {
        code: code.replace(/\D/g, ""),
        name,
        brand: manualBrand.trim(),
        fragranceCaution: false,
      },
      "label",
    );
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
          <TextInput value={query} onChange={(event) => setQuery(event.target.value)} />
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
          <TextInput inputMode="numeric" value={code} onChange={(event) => setCode(event.target.value)} />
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
      {error ? <div className="mt-4"><Notice>{error}</Notice></div> : null}
      {results.length > 0 ? (
        <div className="mt-5 flex flex-col gap-3">
          <h2 className="font-serif text-lg">{t("results")}</h2>
          {results.map((hit) => (
            <button
              key={`${hit.code}-${hit.name}`}
              type="button"
              className="rounded-2xl border border-line-strong bg-paper px-4 py-3 text-left"
              onClick={() => void saveHit(hit, "open-beauty-facts")}
            >
              <p className="text-[10px] tracking-[0.12em] text-rose-deep uppercase">{t("toConfirm")}</p>
              <p className="mt-1 font-serif text-lg">{hit.name || hit.brand}</p>
              <p className="text-sm text-muted">{hit.brand}</p>
              <p className="mt-2 text-sm text-sage-deep">{t("saveToMine")}</p>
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
          <Field label={t("nameFromPack")}>
            <TextInput value={manualName} onChange={(event) => setManualName(event.target.value)} />
          </Field>
          <Field label={t("brandOptional")}>
            <TextInput value={manualBrand} onChange={(event) => setManualBrand(event.target.value)} />
          </Field>
          <PrimaryButton type="submit">{t("saveUnknown")}</PrimaryButton>
        </form>
      ) : null}
    </Screen>
  );
}
