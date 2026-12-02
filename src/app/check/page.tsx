"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Search } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { useLanguage } from "@/components/LanguageProvider";

function normalizeTicketCodeInput(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, "");
  if (/^\d{4,6}$/.test(cleaned)) {
    return `NV-${cleaned}`;
  }
  return cleaned;
}

export default function CheckTicketPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [codeInput, setCodeInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const code = normalizeTicketCodeInput(codeInput);

    if (!/^NV-\d{4,6}$/.test(code)) {
      setError(t.checkNotFound);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/appointments/${encodeURIComponent(code)}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setError(res.status === 429 ? t.errRateLimited : t.checkNotFound);
        return;
      }
      router.push(`/ticket/${code}`);
    } catch {
      setError(t.errGeneric);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 pt-12 sm:pt-16">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h1 className="text-xl font-bold text-ink">{t.checkTitle}</h1>
          <p className="mt-1.5 text-sm text-ink-muted">{t.checkDesc}</p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="ticket-code"
                className="mb-1.5 block text-xs font-semibold text-ink"
              >
                {t.checkInputLabel}
              </label>
              <input
                id="ticket-code"
                type="text"
                required
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value.toUpperCase());
                  if (error) setError("");
                }}
                placeholder={t.checkInputPlaceholder}
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 font-mono text-base uppercase tracking-wider text-ink placeholder:text-ink-faint focus:border-clinic focus:outline-none focus:ring-2 focus:ring-clinic-ring/40"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !codeInput.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-clinic px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-clinic-hover disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              <span>{t.checkButton}</span>
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
