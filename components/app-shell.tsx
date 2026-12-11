"use client";

import { BottomNav } from "@/components/bottom-nav";
import { WelcomeScreen } from "@/components/welcome-screen";
import { useI18n } from "@/lib/i18n/context";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { welcomed } = useI18n();
  const bare = !welcomed && pathname === "/";

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  if (bare) return <WelcomeScreen />;

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[480px]">
      <div className="pb-[calc(4.75rem+env(safe-area-inset-bottom))]">{children}</div>
      <BottomNav />
    </div>
  );
}
