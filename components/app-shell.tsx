"use client";

import { BottomNav } from "@/components/bottom-nav";
import { WelcomeScreen } from "@/components/welcome-screen";
import { useI18n } from "@/lib/i18n/context";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLInputElement) {
    const type = target.type;
    return !["button", "checkbox", "file", "hidden", "image", "radio", "range", "reset", "submit"].includes(type);
  }
  return target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target.isContentEditable;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { welcomed } = useI18n();
  const bare = !welcomed && pathname === "/";
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  useEffect(() => {
    let blurTimer = 0;
    const onFocusIn = (event: FocusEvent) => {
      window.clearTimeout(blurTimer);
      if (isEditableTarget(event.target)) setEditing(true);
    };
    const onFocusOut = () => {
      // Allow tabbing/tapping between fields without flashing the nav.
      blurTimer = window.setTimeout(() => {
        setEditing(isEditableTarget(document.activeElement));
      }, 40);
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      window.clearTimeout(blurTimer);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  if (bare) return <WelcomeScreen />;

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[480px]">
      <div
        className={
          editing ? "pb-8" : "pb-[calc(4.75rem+env(safe-area-inset-bottom))]"
        }
      >
        {children}
      </div>
      {editing ? null : <BottomNav />}
    </div>
  );
}
