import { notFound } from "next/navigation";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { isLocale, localeDirection, locales, type Locale } from "@/i18n/locales";
import "../globals.css";

export const metadata: Metadata = {
  title: "Siavash Mohammadi",
  robots: { index: false, follow: false },
};

// The saved theme is request-specific and determines the root document theme.
export const instant = false;


export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale: value } = await params;
  if (!isLocale(value)) notFound();
  const locale = value as Locale;
  const requestHeaders = await headers();
  const savedTheme = requestHeaders.get("cookie")?.match(/(?:^|;\s*)site-theme=(dark|light)(?:;|$)/)?.[1];
  const initialTheme = savedTheme === "dark" ? "dark" : "light";
  return (
    <html lang={locale} dir={localeDirection[locale]} data-theme={initialTheme}>
      <body>
        <SiteShell locale={locale} initialTheme={initialTheme}>{children}</SiteShell>
      </body>
    </html>
  );
}


