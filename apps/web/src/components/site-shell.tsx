"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { Locale } from "@/i18n/locales";
import { articleUiCopy, localeNames, locales, shellCopy } from "@/i18n/locales";

type Props = {
  locale: Locale;
  initialTheme: "light" | "dark";
  children: React.ReactNode;
};

export function SiteShell({ locale, initialTheme, children }: Props) {
  const copy = shellCopy[locale];
  const router = useRouter();
  const pathname = usePathname();
  const [theme, setTheme] = useState<"light" | "dark">(initialTheme);
  const [menuOpen, setMenuOpen] = useState(false);

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    document.cookie = `site-theme=${nextTheme}; Path=/; Max-Age=31536000; SameSite=Lax`;
  }

  return (
    <div className="site-frame">
      <a className="skip-link" href="#main">{copy.skip}</a>
      <header className="site-header">
        <Link className="identity" href={`/${locale}`} aria-label="SM">
          <span className="monogram" aria-hidden="true">SM</span>
          <span className="identity-name">Siavash Mohammadi</span>
        </Link>
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="site-navigation"
          aria-label={menuOpen ? copy.closeMenu : copy.openMenu}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span>
        </button>
        <nav id="site-navigation" className={menuOpen ? "site-nav is-open" : "site-nav"} aria-label={copy.menu}>
          <Link className="nav-link" href={`/${locale}`} onClick={() => setMenuOpen(false)} aria-current={pathname === `/${locale}` ? "page" : undefined}>
            {copy.home}
          </Link>
          <Link className="nav-link" href={`/${locale}/about`} onClick={() => setMenuOpen(false)} aria-current={pathname === `/${locale}/about` ? "page" : undefined}>
            {copy.about}
          </Link>
          <Link className="nav-link" href={`/${locale}/projects`} onClick={() => setMenuOpen(false)} aria-current={pathname?.startsWith(`/${locale}/projects`) ? "page" : undefined}>
            {copy.work}
          </Link>
          <Link className="nav-link" href={`/${locale}/articles`} onClick={() => setMenuOpen(false)} aria-current={pathname?.startsWith(`/${locale}/articles`) ? "page" : undefined}>
            {articleUiCopy[locale].title}
          </Link>
          <Link className="nav-link" href={`/${locale}/resources`} onClick={() => setMenuOpen(false)} aria-current={pathname?.startsWith(`/${locale}/resources`) ? "page" : undefined}>
            {copy.resources}
          </Link>
        </nav>
        <div className="header-controls">
          <label className="locale-control">
            <span className="sr-only">{localeNames[locale]}</span>
            <select
              aria-label={localeNames[locale]}
              value={locale}
              onChange={(event) => router.push(`/${event.target.value}`)}
            >
              {locales.map((option) => <option key={option} value={option}>{option.toUpperCase()}</option>)}
            </select>
          </label>
          <button
            className="theme-toggle"
            type="button"
            onClick={toggleTheme}
            aria-label={`${copy.switchTheme}: ${theme === "light" ? copy.darkTheme : copy.lightTheme}`}
            aria-pressed={theme === "dark"}
          >
            <span aria-hidden="true">{theme === "light" ? "◐" : "☼"}</span>
            <span className="theme-label">{theme === "light" ? copy.darkTheme : copy.lightTheme}</span>
          </button>
        </div>
      </header>
      {children}
      <footer className="site-footer">
        <Link className="footer-identity" href={`/${locale}`}>SM <span>{copy.footer}</span></Link>
        <div className="footer-links">
          <Link className="footer-articles" href={`/${locale}/articles`}>{articleUiCopy[locale].title}</Link>
          <Link className="footer-articles" href={`/${locale}/resources`}>{copy.resources}</Link>
          <Link className="footer-articles" href={`/${locale}/newsletter`}>{copy.newsletter}</Link>
          <Link className="footer-articles" href={`/${locale}/contact`}>{copy.contact}</Link>
          <Link className="footer-articles" href={`/${locale}/account/login`}>{copy.account}</Link>
        </div>
      </footer>
    </div>
  );
}
