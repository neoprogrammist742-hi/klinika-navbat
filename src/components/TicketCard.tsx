"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  Printer,
  RotateCcw,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { PhoneInput } from "./PhoneInput";
import { formatDateLong, formatSlotEnd } from "@/lib/time";
import { UZ_PHONE_REGEX, normalizeUzPhone } from "@/lib/validation";

export interface TicketDTO {
  code: string;
  appointmentDate: string;
  slotTime: string;
  patientName: string;
  maskedPhone: string;
  note: string | null;
  status: "PENDING" | "ARRIVED" | "CANCELLED";
  source: "WEB" | "TELEGRAM";
  doctor: {
    id: string;
    nameUz: string;
    nameRu: string;
    specialtyUz: string;
    specialtyRu: string;
    room: string;
    avatarColor: string;
  };
}

export function TicketCard({ initialTicket }: { initialTicket: TicketDTO }) {
  const { lang, t } = useLanguage();
  const [ticket, setTicket] = useState<TicketDTO>(initialTicket);
  const [copied, setCopied] = useState(false);

  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelPhone, setCancelPhone] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [cancelSuccess, setCancelSuccess] = useState(false);

  const doctorName = lang === "ru" ? ticket.doctor.nameRu : ticket.doctor.nameUz;
  const specialty =
    lang === "ru" ? ticket.doctor.specialtyRu : ticket.doctor.specialtyUz;

  const statusMeta = {
    PENDING: {
      label: t.statusPending,
      badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    },
    ARRIVED: {
      label: t.statusArrived,
      badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    },
    CANCELLED: {
      label: t.statusCancelled,
      badgeClass: "border-red-200 bg-red-50 text-red-800",
    },
  }[ticket.status];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ticket.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCancelError("");
    const normalized = normalizeUzPhone(cancelPhone);
    if (!UZ_PHONE_REGEX.test(normalized)) {
      setCancelError(t.errInvalidPhone);
      return;
    }

    setCancelling(true);
    try {
      const res = await fetch(
        `/api/appointments/${encodeURIComponent(ticket.code)}/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ patientPhone: normalized }),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setCancelError(
          data.error === "PHONE_MISMATCH" ? t.cancelPhoneMismatch : t.errGeneric
        );
        return;
      }

      setTicket((prev) => ({ ...prev, status: "CANCELLED" }));
      setCancelSuccess(true);
      setShowCancelForm(false);
    } catch {
      setCancelError(t.errGeneric);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg pb-12">
      {/* Registration Slip Card */}
      <div className="print-only-card relative overflow-hidden rounded-2xl border border-border bg-surface">
        {/* Top slip header */}
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-clinic">
                {t.brandName}
              </p>
              <h1 className="mt-1 text-xl font-bold text-ink">{t.ticketTitle}</h1>
              <p className="mt-0.5 text-xs text-ink-muted">{t.ticketSubtitle}</p>
            </div>
            <span
              className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>

          {/* Code Display */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-canvas px-4 py-3.5">
            <div>
              <span className="block text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                {t.ticketCodeLabel}
              </span>
              <span className="mt-0.5 block font-mono text-3xl font-bold tracking-tight text-ink">
                {ticket.code}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="no-print inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-subtle"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-clinic" />
                  <span>{t.codeCopied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-ink-muted" />
                  <span>{t.copyCode}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Perforated ticket divider */}
        <div className="relative flex items-center">
          <div className="-ml-3 h-6 w-6 rounded-full border border-border bg-canvas" />
          <div className="w-full border-t border-dashed border-border" />
          <div className="-mr-3 h-6 w-6 rounded-full border border-border bg-canvas" />
        </div>

        {/* Slip details */}
        <div className="p-5 sm:p-6">
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-ink-muted">{t.summaryDoctor}</dt>
              <dd className="mt-0.5 font-semibold text-ink">{doctorName}</dd>
              <dd className="text-xs text-ink-muted">
                {specialty} · {t.roomLabel} {ticket.doctor.room}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-ink-muted">{t.summaryDate}</dt>
              <dd className="mt-0.5 font-semibold text-ink">
                {formatDateLong(ticket.appointmentDate, lang)}
              </dd>
              <dd className="font-mono text-xs font-semibold text-clinic">
                {ticket.slotTime}–{formatSlotEnd(ticket.slotTime)}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-ink-muted">{t.patientLabel}</dt>
              <dd className="mt-0.5 font-semibold text-ink">{ticket.patientName}</dd>
            </div>

            <div>
              <dt className="text-xs text-ink-muted">{t.phoneLabel}</dt>
              <dd className="mt-0.5 font-mono text-sm text-ink">
                {ticket.maskedPhone}
              </dd>
            </div>

            {ticket.note && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-ink-muted">{t.noteLabel}</dt>
                <dd className="mt-0.5 text-sm text-ink">{ticket.note}</dd>
              </div>
            )}
          </dl>

          <div className="no-print mt-6 flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
            >
              <Printer className="h-4 w-4 text-ink-muted" />
              <span>{t.printTicket}</span>
            </button>

            <Link
              href="/"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-clinic px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-clinic-hover"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.bookAnother}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Cancel confirmation banner */}
      {cancelSuccess && (
        <div className="no-print mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {t.cancelSuccess}
        </div>
      )}

      {/* Self-service patient cancellation (only when PENDING) */}
      {ticket.status === "PENDING" && (
        <div className="no-print mt-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          {!showCancelForm ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-ink-muted max-w-xs">{t.cancelTicketDesc}</p>
              <button
                type="button"
                onClick={() => setShowCancelForm(true)}
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
              >
                {t.cancelButton}
              </button>
            </div>
          ) : (
            <form onSubmit={handleCancelSubmit} className="space-y-3">
              <div className="text-xs font-semibold text-ink">
                {t.cancelTicketTitle}
              </div>
              <p className="text-xs text-ink-muted">{t.cancelTicketDesc}</p>

              <PhoneInput
                required
                value={cancelPhone}
                onChange={(val) => {
                  setCancelPhone(val);
                  if (cancelError) setCancelError("");
                }}
              />

              {cancelError && (
                <div className="flex items-center gap-2 text-xs text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{cancelError}</span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={cancelling}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
                >
                  {cancelling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{cancelling ? t.cancellingButton : t.cancelButton}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCancelForm(false);
                    setCancelError("");
                  }}
                  className="rounded-xl border border-border px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink"
                >
                  ✕
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
