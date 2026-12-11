"use client";

import { PrimaryButton, QuietButton } from "@/components/ui";
import {
  DEFAULT_INGREDIENTS_CROP,
  loadImageFromBlob,
  type NormalizedCrop,
} from "@/lib/products/ocr-preprocess";
import { useEffect, useRef, useState } from "react";

type Corner = "nw" | "ne" | "sw" | "se";

type DragMode =
  | { kind: "move"; startX: number; startY: number; origin: NormalizedCrop }
  | { kind: "resize"; corner: Corner; startX: number; startY: number; origin: NormalizedCrop };

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function IngredientsCrop({
  file,
  busy,
  title,
  hint,
  confirmLabel,
  cancelLabel,
  onCancel,
  onConfirm,
}: {
  file: File;
  busy: boolean;
  title: string;
  hint: string;
  confirmLabel: string;
  cancelLabel: string;
  onCancel: () => void;
  onConfirm: (crop: NormalizedCrop) => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [natural, setNatural] = useState({ w: 1, h: 1 });
  const [crop, setCrop] = useState<NormalizedCrop>(DEFAULT_INGREDIENTS_CROP);
  const dragRef = useRef<DragMode | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    let cancelled = false;
    void loadImageFromBlob(file).then((image) => {
      if (!cancelled) setNatural({ w: image.naturalWidth, h: image.naturalHeight });
    });
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  function clientToNorm(clientX: number, clientY: number) {
    const el = frameRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: clamp((clientX - rect.left) / rect.width, 0, 1),
      y: clamp((clientY - rect.top) / rect.height, 0, 1),
    };
  }

  function beginMove(event: React.PointerEvent) {
    if (busy) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    const point = clientToNorm(event.clientX, event.clientY);
    dragRef.current = { kind: "move", startX: point.x, startY: point.y, origin: crop };
  }

  function beginResize(event: React.PointerEvent, corner: Corner) {
    if (busy) return;
    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    const point = clientToNorm(event.clientX, event.clientY);
    dragRef.current = { kind: "resize", corner, startX: point.x, startY: point.y, origin: crop };
  }

  function onPointerMove(event: React.PointerEvent) {
    const drag = dragRef.current;
    if (!drag) return;
    const point = clientToNorm(event.clientX, event.clientY);
    const dx = point.x - drag.startX;
    const dy = point.y - drag.startY;
    if (drag.kind === "move") {
      setCrop({
        x: clamp(drag.origin.x + dx, 0, 1 - drag.origin.width),
        y: clamp(drag.origin.y + dy, 0, 1 - drag.origin.height),
        width: drag.origin.width,
        height: drag.origin.height,
      });
      return;
    }
    const next = { ...drag.origin };
    if (drag.corner.includes("w")) {
      const right = drag.origin.x + drag.origin.width;
      next.x = clamp(drag.origin.x + dx, 0, right - 0.12);
      next.width = right - next.x;
    }
    if (drag.corner.includes("e")) {
      next.width = clamp(drag.origin.width + dx, 0.12, 1 - drag.origin.x);
    }
    if (drag.corner.includes("n")) {
      const bottom = drag.origin.y + drag.origin.height;
      next.y = clamp(drag.origin.y + dy, 0, bottom - 0.12);
      next.height = bottom - next.y;
    }
    if (drag.corner.includes("s")) {
      next.height = clamp(drag.origin.height + dy, 0.12, 1 - drag.origin.y);
    }
    setCrop(next);
  }

  function endDrag() {
    dragRef.current = null;
  }

  const aspect = natural.w / Math.max(natural.h, 1);

  return (
    <div className="mt-4 rounded-2xl border border-line-strong bg-paper p-3">
      <h3 className="font-serif text-lg">{title}</h3>
      <p className="mt-1 text-sm leading-5 text-muted">{hint}</p>
      <div
        ref={frameRef}
        className="relative mt-3 w-full touch-none overflow-hidden rounded-xl bg-ink"
        style={{ aspectRatio: `${aspect}` }}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {previewUrl ? (
          // Local object URL for crop framing only.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt=""
            className="pointer-events-none block h-full w-full select-none object-contain"
            draggable={false}
          />
        ) : null}
        <div
          role="presentation"
          className="absolute cursor-move border-2 border-sage"
          style={{
            left: `${crop.x * 100}%`,
            top: `${crop.y * 100}%`,
            width: `${crop.width * 100}%`,
            height: `${crop.height * 100}%`,
            boxShadow: "0 0 0 9999px rgba(28, 25, 23, 0.55)",
          }}
          onPointerDown={beginMove}
        >
          <span className="pointer-events-none absolute inset-x-2 top-2 text-center text-[10px] tracking-[0.12em] text-paper uppercase">
            INCI
          </span>
          {(["nw", "ne", "sw", "se"] as const).map((corner) => (
            <button
              key={corner}
              type="button"
              aria-label={corner}
              className={`absolute h-5 w-5 rounded-full border-2 border-sage bg-paper ${
                corner.startsWith("n") ? "-top-2.5" : "-bottom-2.5"
              } ${corner.endsWith("w") ? "-left-2.5" : "-right-2.5"}`}
              onPointerDown={(event) => beginResize(event, corner)}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        <PrimaryButton type="button" disabled={busy} onClick={() => onConfirm(crop)}>
          {confirmLabel}
        </PrimaryButton>
        <QuietButton type="button" onClick={onCancel}>
          {cancelLabel}
        </QuietButton>
      </div>
    </div>
  );
}
