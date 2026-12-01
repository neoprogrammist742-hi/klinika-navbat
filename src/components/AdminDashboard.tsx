"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LogOut,
  RefreshCw,
  RotateCcw,
  Search,
  XCircle,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { formatUzPhoneDisplay } from "@/lib/validation";

type AppointmentStatus = "PENDING" | "ARRIVED" | "CANCELLED";

interface AdminDoctorOption {
  id: string;
  nameUz: string;
  nameRu: string;
  specialtyUz: string;
  specialtyRu: string;
  room: string;
}

interface AdminAppointmentRow {
  id: string;
  code: string;
  appointmentDate: string;
  slotTime: string;
  patientName: string;
  patientPhone: string;
  note: string | null;
  source: "WEB" | "TELEGRAM";
  status: AppointmentStatus;
  doctor: {
    id: string;
    nameUz: string;
    nameRu: string;
    specialtyUz: string;
    specialtyRu: string;
    room: string;
  };
}

interface AdminStats {
  total: number;
  pending: number;
  arrived: number;
  cancelled: number;
}

interface AdminDashboardProps {
  doctors: AdminDoctorOption[];
  todayDate: string;
  tomorrowDate: string;
}

export function AdminDashboard({
  doctors,
  todayDate,
  tomorrowDate,
}: AdminDashboardProps) {
  const router = useRouter();
  const { lang, t } = useLanguage();

  const [dateFilter, setDateFilter] = useState<string>(todayDate);
  const [doctorFilter, setDoctorFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");

  const [appointments, setAppointments] = useState<AdminAppointmentRow[]>([]);
  const [stats, setStats] = useState<AdminStats>({
    total: 0,
    pending: 0,
    arrived: 0,
    cancelled: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string>("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setActionError("");
    try {
      const params = new URLSearchParams();
      if (dateFilter) params.set("date", dateFilter);
      if (doctorFilter) params.set("doctorId", doctorFilter);
      if (statusFilter) params.set("status", statusFilter);
      if (debouncedQuery) params.set("q", debouncedQuery);

      const res = await fetch(`/api/admin/appointments?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }

      if (!res.ok) {
        throw new Error("Failed to load appointments");
      }

      const data = (await res.json()) as {
        appointments: AdminAppointmentRow[];
        stats: AdminStats;
      };
      setAppointments(data.appointments);
      setStats(data.stats);
    } catch {
      setActionError(t.errGeneric);
    } finally {
      setLoading(false);
    }
  }, [dateFilter, doctorFilter, statusFilter, debouncedQuery, router, t.errGeneric]);

  useEffect(() => {
    void fetchAppointments();
  }, [fetchAppointments]);

  const handleStatusChange = async (id: string, nextStatus: AppointmentStatus) => {
    setUpdatingId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/admin/appointments/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setActionError(data.error === "SLOT_TAKEN" ? t.errSlotTaken : t.errGeneric);
        return;
      }

      await fetchAppointments();
    } catch {
      setActionError(t.errGeneric);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const statusBadge = (status: AppointmentStatus) => {
    switch (status) {
      case "PENDING":
        return (
          <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
            {t.statusPending}
          </span>
        );
      case "ARRIVED":
        return (
          <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
            {t.statusArrived}
          </span>
        );
      case "CANCELLED":
        return (
          <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-800">
            {t.statusCancelled}
          </span>
        );
    }
  };

  const renderActions = (row: AdminAppointmentRow) => {
    const busy = updatingId === row.id;
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {row.status !== "ARRIVED" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleStatusChange(row.id, "ARRIVED")}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{t.adminActionArrived}</span>
          </button>
        )}

        {row.status !== "CANCELLED" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleStatusChange(row.id, "CANCELLED")}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50"
          >
            <XCircle className="h-3.5 w-3.5" />
            <span>{t.adminActionCancel}</span>
          </button>
        )}

        {row.status !== "PENDING" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleStatusChange(row.id, "PENDING")}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-subtle hover:text-ink disabled:opacity-50"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{t.adminActionRestore}</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="pb-12 space-y-5">
      {/* Top Admin Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.adminBackToSite}</span>
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">
            {t.adminDashboardTitle}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchAppointments()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-subtle disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{t.adminRefresh}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t.adminLogout}</span>
          </button>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-3.5">
          <div className="text-xs font-medium text-ink-muted">{t.adminTotal}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-ink">
            {stats.total}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-3.5">
          <div className="text-xs font-medium text-amber-700">{t.statusPending}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-ink">
            {stats.pending}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-3.5">
          <div className="text-xs font-medium text-emerald-700">{t.statusArrived}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-ink">
            {stats.arrived}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-3.5">
          <div className="text-xs font-medium text-red-700">{t.statusCancelled}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-ink">
            {stats.cancelled}
          </div>
        </div>
      </div>

      {/* Filters Card */}
      <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDateFilter(todayDate)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              dateFilter === todayDate
                ? "border-clinic bg-clinic text-white"
                : "border-border bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            {t.todayLabel}
          </button>
          <button
            type="button"
            onClick={() => setDateFilter(tomorrowDate)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              dateFilter === tomorrowDate
                ? "border-clinic bg-clinic text-white"
                : "border-border bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            {t.tomorrowLabel}
          </button>
          <button
            type="button"
            onClick={() => setDateFilter("")}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              dateFilter === ""
                ? "border-clinic bg-clinic text-white"
                : "border-border bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            {t.adminFilterAllDates}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="date"
            aria-label={t.adminFilterDate}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-clinic focus:outline-none"
          />

          <select
            aria-label={t.adminFilterDoctor}
            value={doctorFilter}
            onChange={(e) => setDoctorFilter(e.target.value)}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-clinic focus:outline-none"
          >
            <option value="">{t.adminFilterAllDoctors}</option>
            {doctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {lang === "ru" ? doc.nameRu : doc.nameUz}
              </option>
            ))}
          </select>

          <select
            aria-label={t.adminFilterStatus}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-clinic focus:outline-none"
          >
            <option value="">{t.adminFilterAllStatuses}</option>
            <option value="PENDING">{t.statusPending}</option>
            <option value="ARRIVED">{t.statusArrived}</option>
            <option value="CANCELLED">{t.statusCancelled}</option>
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.adminSearchPlaceholder}
              className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-faint focus:border-clinic focus:outline-none"
            />
          </div>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-border bg-surface py-14 text-ink-muted">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center text-sm text-ink-muted">
          {t.adminEmpty}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-surface md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-subtle/50 text-xs font-semibold text-ink-muted">
                  <th className="px-4 py-3">{t.ticketCodeLabel}</th>
                  <th className="px-4 py-3">{t.adminFilterDate}</th>
                  <th className="px-4 py-3">{t.adminFilterDoctor}</th>
                  <th className="px-4 py-3">{t.patientLabel}</th>
                  <th className="px-4 py-3">{t.statusLabel}</th>
                  <th className="px-4 py-3 text-right">—</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {appointments.map((row) => (
                  <tr key={row.id} className="hover:bg-canvas/60">
                    <td className="px-4 py-3 align-top">
                      <Link
                        href={`/ticket/${row.code}`}
                        className="font-mono font-bold text-ink hover:text-clinic"
                      >
                        {row.code}
                      </Link>
                      {row.source === "TELEGRAM" && (
                        <span className="ml-1.5 rounded bg-subtle px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                          TG
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top font-mono text-xs text-ink">
                      <div>{row.appointmentDate}</div>
                      <div className="mt-0.5 text-sm font-semibold text-clinic">
                        {row.slotTime}
                      </div>
                    </td>

                    <td className="px-4 py-3 align-top">
                      <div className="font-medium text-ink">
                        {lang === "ru" ? row.doctor.nameRu : row.doctor.nameUz}
                      </div>
                      <div className="text-xs text-ink-muted">
                        {lang === "ru"
                          ? row.doctor.specialtyRu
                          : row.doctor.specialtyUz}{" "}
                        · {t.roomLabel} {row.doctor.room}
                      </div>
                    </td>

                    <td className="px-4 py-3 align-top">
                      <div className="font-medium text-ink">{row.patientName}</div>
                      <div className="font-mono text-xs text-ink-muted">
                        {formatUzPhoneDisplay(row.patientPhone)}
                      </div>
                      {row.note && (
                        <div className="mt-1 max-w-xs truncate text-xs text-ink-muted">
                          {row.note}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top">{statusBadge(row.status)}</td>

                    <td className="px-4 py-3 align-top">
                      <div className="flex justify-end">{renderActions(row)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {appointments.map((row) => (
              <div
                key={row.id}
                className="rounded-2xl border border-border bg-surface p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/ticket/${row.code}`}
                        className="font-mono text-base font-bold text-ink"
                      >
                        {row.code}
                      </Link>
                      <span className="font-mono text-xs font-semibold text-clinic">
                        {row.appointmentDate} · {row.slotTime}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-ink">
                      {row.patientName}
                    </div>
                    <div className="font-mono text-xs text-ink-muted">
                      {formatUzPhoneDisplay(row.patientPhone)}
                    </div>
                  </div>
                  {statusBadge(row.status)}
                </div>

                <div className="border-t border-border/70 pt-2.5 text-xs text-ink-muted">
                  <span className="font-medium text-ink">
                    {lang === "ru" ? row.doctor.nameRu : row.doctor.nameUz}
                  </span>{" "}
                  · {t.roomLabel} {row.doctor.room}
                  {row.note && <p className="mt-1 text-ink-muted">{row.note}</p>}
                </div>

                <div className="pt-1">{renderActions(row)}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
