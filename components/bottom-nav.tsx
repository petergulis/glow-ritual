"use client";

import { useI18n } from "@/lib/i18n/context";
import { BookOpen, Droplets, House, Sparkles, SunMedium } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", key: "navToday", icon: House, match: (path: string) => path === "/" },
  {
    href: "/routine",
    key: "routine",
    icon: SunMedium,
    match: (path: string) => path.startsWith("/routine"),
  },
  {
    href: "/products",
    key: "products",
    icon: Droplets,
    match: (path: string) => path.startsWith("/products"),
  },
  {
    href: "/journal",
    key: "journal",
    icon: BookOpen,
    match: (path: string) => path.startsWith("/journal"),
  },
  {
    href: "/me-time",
    key: "meTime",
    icon: Sparkles,
    match: (path: string) => path.startsWith("/me-time"),
  },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-[480px] border-t border-line-strong bg-cream pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-5">
        {ITEMS.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-center text-[10px] leading-tight ${
                  active ? "text-sage-deep" : "text-muted"
                }`}
              >
                <Icon size={18} strokeWidth={1.6} aria-hidden />
                <span>{t(item.key)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
