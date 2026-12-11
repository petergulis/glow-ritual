import type { Metadata, Viewport } from "next";
import { Newsreader, Outfit } from "next/font/google";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { I18nProvider } from "@/lib/i18n/context";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin", "latin-ext"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Glow Ritual",
  description: "Osobný priestor na jednoduchú starostlivosť o pleť.",
  applicationName: "Glow Ritual",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Glow Ritual",
    statusBarStyle: "default",
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#F7F3EC",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Helps Chrome/Android keep layout usable when the soft keyboard opens.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sk" className={`${newsreader.variable} ${outfit.variable} h-full antialiased`}>
      <body className="min-h-dvh bg-cream font-sans text-ink">
        <I18nProvider>
          <Suspense fallback={<div className="min-h-dvh bg-cream" />}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </I18nProvider>
      </body>
    </html>
  );
}
