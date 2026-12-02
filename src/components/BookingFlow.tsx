"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  Loader2,
  MapPin,
  User,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { PhoneInput } from "./PhoneInput";
import {
  BookableDay,
  TIME_SLOTS,
  formatDateLong,
  formatShortWeekday,
  formatSlotEnd,
} from "@/lib/time";
import { UZ_PHONE_REGEX, normalizeUzPhone } from "@/lib/validation";

export interface DoctorDTO {
  id: string;
  slug: string;
  nameUz: string;
  nameRu: string;
  specialtyUz: string;
  specialtyRu: string;
  bioUz: string;
  bioRu: string;
  room: string;
  experienceYears: number;
  avatarColor: string;
}

interface SlotItem {
  time: string;
  status: "free" | "booked" | "past";
}

interface BookingFlowProps {
  doctors: DoctorDTO[];
  bookableDays: BookableDay[];
  initialDate: string;
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^(Dr\.|Др\.)\s*/i, "").trim();
  const parts = cleaned.split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function BookingFlow({
  doctors,
  bookableDays,
  initialDate,
}: BookingFlowProps) {
  const router = useRouter();
  const { lang, t } = useLanguage();

  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(
    doctors[0]?.id ?? ""
  );
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [selectedSlot, setSelectedSlot] = useState<string>("");

  const [slots, setSlots] = useState<SlotItem[]>(() =>
    TIME_SLOTS.map((time) => ({ time, status: "free" }))
  );
  const [slotsLoading, setSlotsLoading] = useState<boolean>(true);
  const [isSelectedSunday, setIsSelectedSunday] = useState<boolean>(false);

  const [patientName, setPatientName] = useState<string>("");
  const [patientPhone, setPatientPhone] = useState<string>("");
  const [note, setNote] = useState<string>("");

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const selectedDoctor = doctors.find((d) => d.id === selectedDoctorId) ?? null;

  const mapServerError = useCallback(
    (code: string): string => {
      switch (code) {
        case "SLOT_TAKEN":
          return t.errSlotTaken;
        case "SLOT_IN_PAST":
          return t.errSlotPast;
        case "SUNDAY_CLOSED":
          return t.errSunday;
        case "PHONE_LIMIT_DOCTOR":
          return t.errPhoneLimitDoctor;
        case "PHONE_LIMIT_DAILY":
          return t.errPhoneLimitDaily;
        case "INVALID_PHONE":
          return t.errInvalidPhone;
        case "NAME_TOO_SHORT":
          return t.errNameShort;
        case "RATE_LIMITED":
          return t.errRateLimited;
        default:
          return t.errGeneric;
      }
    },
    [t]
  );

  const fetchSlots = useCallback(async (doctorId: string, date: string) => {
    if (!doctorId || !date) return;
    setSlotsLoading(true);
    try {
      const res = await fetch(
        `/api/slots?doctorId=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(date)}`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        throw new Error("Failed to load slots");
      }
      const data = (await res.json()) as {
        isSunday: boolean;
        slots: SlotItem[];
      };
      setIsSelectedSunday(data.isSunday);
      setSlots(data.slots);
      setSelectedSlot((prev) => {
        if (!prev) return "";
        const stillFree = data.slots.some((s) => s.time === prev && s.status === "free");
        return stillFree ? prev : "";
      });
    } catch {
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSlots(selectedDoctorId, selectedDate);
  }, [selectedDoctorId, selectedDate, fetchSlots]);

  const handleSelectDoctor = (doctorId: string) => {
    setSelectedDoctorId(doctorId);
    setSelectedSlot("");
    setErrorMsg("");
  };

  const handleSelectDate = (day: BookableDay) => {
    if (day.isSunday) return;
    setSelectedDate(day.date);
    setSelectedSlot("");
    setErrorMsg("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!selectedDoctorId) {
      setErrorMsg(t.errSelectDoctor);
      return;
    }
    if (!selectedSlot) {
      setErrorMsg(t.errSelectSlot);
      return;
    }
    if (patientName.trim().length < 2) {
      setErrorMsg(t.errNameShort);
      return;
    }
    const normalizedPhone = normalizeUzPhone(patientPhone);
    if (!UZ_PHONE_REGEX.test(normalizedPhone)) {
      setErrorMsg(t.errInvalidPhone);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: selectedDoctorId,
          appointmentDate: selectedDate,
          slotTime: selectedSlot,
          patientName: patientName.trim(),
          patientPhone: normalizedPhone,
          note: note.trim() || undefined,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        appointment?: { code: string };
      };

      if (!res.ok) {
        const code = data.error ?? "GENERIC";
        setErrorMsg(mapServerError(code));
        if (code === "SLOT_TAKEN" || code === "SLOT_IN_PAST") {
          void fetchSlots(selectedDoctorId, selectedDate);
        }
        return;
      }

      if (data.appointment?.code) {
        router.push(`/ticket/${data.appointment.code}`);
      }
    } catch {
      setErrorMsg(t.errGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  const freeCount = slots.filter((s) => s.status === "free").length;
  const doctorName = selectedDoctor
    ? lang === "ru"
      ? selectedDoctor.nameRu
      : selectedDoctor.nameUz
    : "";
  const doctorSpecialty = selectedDoctor
    ? lang === "ru"
      ? selectedDoctor.specialtyRu
      : selectedDoctor.specialtyUz
    : "";

  return (
    <form onSubmit={handleSubmit} className="pb-28 lg:pb-12">
      {/* Compact Page Heading */}
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
            {t.heroTitle}
          </h1>
          <p className="mt-1 text-sm text-ink-muted max-w-xl">{t.heroDesc}</p>
        </div>
        <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ink-muted">
          <Clock className="h-3.5 w-3.5 text-clinic" />
          <span>{t.workingHoursBadge}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left column: 3 progressive steps */}
        <div className="space-y-6 lg:col-span-8">
          {/* Step 1: Doctor selection */}
          <section className="rounded-2xl border border-border bg-surface p-4 sm:p-6">
            <h2 className="text-base font-bold text-ink mb-4">{t.step1Title}</h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {doctors.map((doc) => {
                const isSelected = doc.id === selectedDoctorId;
                const name = lang === "ru" ? doc.nameRu : doc.nameUz;
                const specialty = lang === "ru" ? doc.specialtyRu : doc.specialtyUz;
                const bio = lang === "ru" ? doc.bioRu : doc.bioUz;

                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => handleSelectDoctor(doc.id)}
                    aria-pressed={isSelected}
                    className={`group relative flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                      isSelected
                        ? "border-clinic bg-clinic-soft/55 ring-1 ring-clinic"
                        : "border-border bg-surface hover:border-ink-faint/60"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span
                            style={{ backgroundColor: doc.avatarColor }}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-bold tracking-wider text-white"
                          >
                            {getInitials(name)}
                          </span>
                          <div>
                            <div className="text-sm font-bold text-ink leading-snug">
                              {name}
                            </div>
                            <div className="text-xs font-medium text-clinic mt-0.5">
                              {specialty}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            isSelected
                              ? "border-clinic bg-clinic text-white"
                              : "border-border bg-canvas"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </span>
                      </div>

                      <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">
                        {bio}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center gap-3 border-t border-border/70 pt-2.5 text-[11px] font-medium text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {t.roomLabel} {doc.room}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{t.experienceLabel(doc.experienceYears)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Date & Time slots */}
          <section className="rounded-2xl border border-border bg-surface p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-bold text-ink">{t.step2Title}</h2>
              {!slotsLoading && !isSelectedSunday && (
                <span className="text-xs font-medium text-ink-muted">
                  {freeCount > 0 ? t.slotsFreeCount(freeCount) : t.noSlotsLeft}
                </span>
              )}
            </div>

            {/* Horizontal 14-day strip */}
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-2 snap-x">
              {bookableDays.map((day, idx) => {
                const isSelected = day.date === selectedDate;
                const dayNumber = day.date.slice(8, 10);
                const subLabel = day.isSunday
                  ? t.sundayClosed
                  : day.isToday
                    ? t.todayLabel
                    : idx === 1
                      ? t.tomorrowLabel
                      : formatShortWeekday(day.weekday, lang);

                return (
                  <button
                    key={day.date}
                    type="button"
                    disabled={day.isSunday}
                    onClick={() => handleSelectDate(day)}
                    className={`snap-start flex min-w-[74px] flex-col items-center justify-center rounded-xl border px-2.5 py-2.5 transition-colors ${
                      day.isSunday
                        ? "cursor-not-allowed border-dashed border-border/70 bg-subtle/40 text-ink-faint"
                        : isSelected
                          ? "border-clinic bg-clinic text-white"
                          : "border-border bg-surface text-ink hover:border-clinic/60"
                    }`}
                  >
                    <span
                      className={`text-[11px] font-medium ${
                        day.isSunday
                          ? "text-ink-faint"
                          : isSelected
                            ? "text-white/85"
                            : "text-ink-muted"
                      }`}
                    >
                      {subLabel}
                    </span>
                    <span className="mt-0.5 font-mono text-base font-bold">
                      {Number(dayNumber)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected date label */}
            <div className="mt-4 mb-3 flex items-center gap-2 text-xs font-semibold text-ink-muted">
              <Calendar className="h-3.5 w-3.5 text-clinic" />
              <span>{formatDateLong(selectedDate, lang)}</span>
            </div>

            {isSelectedSunday ? (
              <div className="rounded-xl border border-border bg-subtle/60 px-4 py-6 text-center text-sm text-ink-muted">
                {t.sundayNotice}
              </div>
            ) : slotsLoading ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {TIME_SLOTS.map((slot) => (
                  <div
                    key={slot}
                    className="h-11 animate-pulse rounded-xl bg-subtle/80"
                  />
                ))}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slots.map((slot) => {
                    const isSelected = selectedSlot === slot.time;
                    const isDisabled = slot.status !== "free";

                    let slotClass =
                      "border-border bg-surface text-ink hover:border-clinic hover:text-clinic";
                    if (isSelected) {
                      slotClass =
                        "border-clinic bg-clinic text-white font-semibold";
                    } else if (slot.status === "booked") {
                      slotClass =
                        "border-transparent bg-subtle text-ink-faint line-through cursor-not-allowed";
                    } else if (slot.status === "past") {
                      slotClass =
                        "border-dashed border-border/70 bg-transparent text-ink-faint/60 cursor-not-allowed";
                    }

                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => {
                          setSelectedSlot(slot.time);
                          setErrorMsg("");
                        }}
                        className={`flex min-h-[44px] items-center justify-center rounded-xl border font-mono text-sm transition-colors ${slotClass}`}
                      >
                        {slot.time}
                      </button>
                    );
                  })}
                </div>

                {/* Slot legend */}
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-border bg-surface" />
                    {t.legendFree}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-clinic" />
                    {t.legendSelected}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-subtle" />
                    {t.legendBusy}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-border" />
                    {t.legendPassed}
                  </span>
                </div>
              </>
            )}
          </section>

          {/* Step 3: Patient info */}
          <section className="rounded-2xl border border-border bg-surface p-4 sm:p-6">
            <h2 className="text-base font-bold text-ink mb-4">{t.step3Title}</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="patient-name"
                  className="mb-1.5 block text-xs font-semibold text-ink"
                >
                  {t.patientNameLabel}
                </label>
                <div className="relative">
                  <input
                    id="patient-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={patientName}
                    onChange={(e) => {
                      setPatientName(e.target.value);
                      if (errorMsg) setErrorMsg("");
                    }}
                    placeholder={t.patientNamePlaceholder}
                    className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-clinic focus:outline-none focus:ring-2 focus:ring-clinic-ring/40"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="patient-phone"
                  className="mb-1.5 block text-xs font-semibold text-ink"
                >
                  {t.patientPhoneLabel}
                </label>
                <PhoneInput
                  id="patient-phone"
                  required
                  value={patientPhone}
                  onChange={(val) => {
                    setPatientPhone(val);
                    if (errorMsg) setErrorMsg("");
                  }}
                />
                <p className="mt-1 text-[11px] text-ink-muted">
                  {t.patientPhoneHint}
                </p>
              </div>
            </div>

            <div className="mt-4">
              <label
                htmlFor="patient-note"
                className="mb-1.5 block text-xs font-semibold text-ink"
              >
                {t.patientNoteLabel}
              </label>
              <input
                id="patient-note"
                type="text"
                maxLength={160}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.patientNotePlaceholder}
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-clinic focus:outline-none focus:ring-2 focus:ring-clinic-ring/40"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs sm:text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{errorMsg}</span>
              </div>
            )}
          </section>
        </div>

        {/* Right column: Desktop Sticky Summary */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h3 className="text-sm font-bold text-ink">{t.summaryTitle}</h3>

            <dl className="mt-4 space-y-3 text-sm border-t border-border pt-4">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-xs text-ink-muted">{t.summaryDoctor}</dt>
                <dd className="text-right font-semibold text-ink">
                  {doctorName || "—"}
                  {doctorSpecialty && (
                    <span className="block text-xs font-normal text-ink-muted">
                      {doctorSpecialty} · {t.roomLabel} {selectedDoctor?.room}
                    </span>
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-xs text-ink-muted">{t.summaryDate}</dt>
                <dd className="font-medium text-ink">
                  {formatDateLong(selectedDate, lang)}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-xs text-ink-muted">{t.summaryTime}</dt>
                <dd className="font-mono font-semibold text-ink">
                  {selectedSlot
                    ? `${selectedSlot}–${formatSlotEnd(selectedSlot)}`
                    : "—"}
                </dd>
              </div>

              {patientName.trim() && (
                <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-3">
                  <dt className="inline-flex items-center gap-1 text-xs text-ink-muted">
                    <User className="h-3.5 w-3.5" />
                    {t.patientLabel}
                  </dt>
                  <dd className="truncate font-medium text-ink max-w-[170px]">
                    {patientName.trim()}
                  </dd>
                </div>
              )}
            </dl>

            <button
              type="submit"
              disabled={submitting || !selectedSlot}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-clinic px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-clinic-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? t.submittingBooking : t.submitBooking}</span>
            </button>

            <p className="mt-3 text-center text-[11px] leading-relaxed text-ink-muted">
              {selectedSlot ? t.privacyHint : t.summaryEmpty}
            </p>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-ink">
              {doctorName}
            </div>
            <div className="font-mono text-xs text-ink-muted">
              {selectedSlot
                ? `${selectedDate} · ${selectedSlot}`
                : t.summaryEmpty}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !selectedSlot}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-clinic px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-clinic-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitting ? t.submittingBooking : t.submitBooking}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
