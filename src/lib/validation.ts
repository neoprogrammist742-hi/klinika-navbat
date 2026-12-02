import { z } from "zod";

export const UZ_PHONE_REGEX = /^\+998\d{9}$/;

/**
 * Normalizes flexible user phone input (e.g., "+998 (90) 123-45-67" or "901234567")
 * into canonical "+998XXXXXXXXX" format.
 */
export function normalizeUzPhone(raw: string): string {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");

  if (digits.length === 9) {
    return `+998${digits}`;
  }
  if (digits.length === 12 && digits.startsWith("998")) {
    return `+${digits}`;
  }
  if (trimmed.startsWith("+")) {
    return `+${digits}`;
  }
  return trimmed;
}

export function isValidUzPhone(phone: string): boolean {
  return UZ_PHONE_REGEX.test(normalizeUzPhone(phone));
}

export function formatUzPhoneDisplay(phone: string): string {
  const normalized = normalizeUzPhone(phone);
  if (!UZ_PHONE_REGEX.test(normalized)) return phone;
  const d = normalized.slice(4); // 9 digits
  return `+998 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7, 9)}`;
}

export function maskPhoneForPublic(phone: string): string {
  const normalized = normalizeUzPhone(phone);
  if (!UZ_PHONE_REGEX.test(normalized)) return phone;
  return `+998 ${normalized.slice(4, 6)} *** ** ${normalized.slice(11, 13)}`;
}

export function maskPatientNameForPublic(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) {
    const first = parts[0];
    if (first.length <= 2) return `${first[0]}*`;
    return `${first.slice(0, 2)}${"*".repeat(Math.min(4, first.length - 2))}`;
  }
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

export const createBookingSchema = z.object({
  doctorId: z.string().min(1, "DOCTOR_REQUIRED"),
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "INVALID_DATE"),
  slotTime: z.string().regex(/^\d{2}:\d{2}$/, "INVALID_SLOT"),
  patientName: z
    .string()
    .trim()
    .min(2, "NAME_TOO_SHORT")
    .max(80, "NAME_TOO_LONG"),
  patientPhone: z
    .string()
    .transform(normalizeUzPhone)
    .refine((val) => UZ_PHONE_REGEX.test(val), "INVALID_PHONE"),
  note: z
    .string()
    .trim()
    .max(160, "NOTE_TOO_LONG")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});

export const cancelByPatientSchema = z.object({
  patientPhone: z
    .string()
    .transform(normalizeUzPhone)
    .refine((val) => UZ_PHONE_REGEX.test(val), "INVALID_PHONE"),
});

export const adminStatusSchema = z.object({
  status: z.enum(["PENDING", "ARRIVED", "CANCELLED"]),
});
