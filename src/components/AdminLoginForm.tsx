"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Lock } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export function AdminLoginForm() {
  const router = useRouter();
  const { t } = useLanguage();

  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      });

      if (!res.ok) {
        setError(res.status === 429 ? t.errRateLimited : t.adminInvalidCreds);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError(t.errGeneric);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm rounded-2xl border border-border bg-surface p-6">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-clinic-soft text-clinic">
          <Lock className="h-4 w-4" />
        </span>
        <div>
          <h1 className="text-lg font-bold text-ink">{t.adminLoginTitle}</h1>
          <p className="text-xs text-ink-muted">{t.adminLoginDesc}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="admin-login"
            className="mb-1.5 block text-xs font-semibold text-ink"
          >
            {t.adminUsername}
          </label>
          <input
            id="admin-login"
            type="text"
            required
            autoComplete="username"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-clinic focus:outline-none focus:ring-2 focus:ring-clinic-ring/40"
          />
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="mb-1.5 block text-xs font-semibold text-ink"
          >
            {t.adminPassword}
          </label>
          <input
            id="admin-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-clinic focus:outline-none focus:ring-2 focus:ring-clinic-ring/40"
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
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-clinic px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-clinic-hover disabled:opacity-50"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{t.adminSignIn}</span>
        </button>
      </form>
    </div>
  );
}
