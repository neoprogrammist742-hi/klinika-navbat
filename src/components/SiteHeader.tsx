"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ShieldCheck } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export function SiteHeader() {
  const pathname = usePathname();
  const { lang, setLang, t } = useLanguage();

  return (
    <header className="no-print sticky top-0 z-30 border-b border-border bg-canvas/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-clinic text-white"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M6.5 2.5H9.5V6.5H13.5V9.5H9.5V13.5H6.5V9.5H2.5V6.5H6.5V2.5Z"
                fill="currentColor"
              />
            </svg>
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[15px] font-bold tracking-tight text-ink">
              {t.brandName}
            </span>
            <span className="hidden text-[11px] font-medium text-ink-muted sm:inline">
              {t.brandSub}
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/check"
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
              pathname === "/check"
                ? "bg-clinic-soft text-clinic"
                : "text-ink-muted hover:bg-subtle hover:text-ink"
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            <span>{t.navCheckTicket}</span>
          </Link>

          <Link
            href="/admin"
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
              pathname.startsWith("/admin")
                ? "bg-clinic-soft text-clinic"
                : "text-ink-muted hover:bg-subtle hover:text-ink"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.navAdmin}</span>
          </Link>

          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center rounded-lg border border-border bg-surface p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => setLang("uz")}
              className={`rounded-md px-2 py-1 transition-colors ${
                lang === "uz"
                  ? "bg-ink text-white"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              UZ
            </button>
            <button
              type="button"
              onClick={() => setLang("ru")}
              className={`rounded-md px-2 py-1 transition-colors ${
                lang === "ru"
                  ? "bg-ink text-white"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              RU
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
