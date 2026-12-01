"use client";

import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { useLanguage } from "@/components/LanguageProvider";

export default function NotFoundPage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 pt-16 text-center">
        <div className="rounded-2xl border border-border bg-surface p-8">
          <p className="font-mono text-xs font-semibold text-ink-muted">404</p>
          <h1 className="mt-2 text-lg font-bold text-ink">{t.checkNotFound}</h1>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/check"
              className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-subtle"
            >
              {t.navCheckTicket}
            </Link>
            <Link
              href="/"
              className="rounded-xl bg-clinic px-4 py-2 text-sm font-semibold text-white hover:bg-clinic-hover"
            >
              {t.navBook}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
