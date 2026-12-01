import crypto from "node:crypto";
import { BookingSource, Prisma } from "@prisma/client";
import { ensurePartialUniqueIndex, prisma } from "./prisma";
import {
  TIME_SLOTS,
  isDateInBookingRange,
  isSlotInPast,
  isSunday,
  isValidSlot,
} from "./time";
import { notifyAdminBookingEvent } from "./telegram-notify";
import { normalizeUzPhone } from "./validation";

export type BookingErrorCode =
  | "INVALID_DATE"
  | "SUNDAY_CLOSED"
  | "INVALID_SLOT"
  | "SLOT_IN_PAST"
  | "DOCTOR_NOT_FOUND"
  | "SLOT_TAKEN"
  | "PHONE_LIMIT_DOCTOR"
  | "PHONE_LIMIT_DAILY"
  | "TICKET_NOT_FOUND"
  | "PHONE_MISMATCH"
  | "CANNOT_CANCEL_ARRIVED";

export class BookingError extends Error {
  public readonly code: BookingErrorCode;
  public readonly status: number;

  constructor(code: BookingErrorCode, status: number, message?: string) {
    super(message ?? code);
    this.code = code;
    this.status = status;
  }
}

export interface SlotAvailability {
  time: string;
  status: "free" | "booked" | "past";
}

export async function getDoctorSlots(doctorId: string, dateStr: string): Promise<{
  date: string;
  isSunday: boolean;
  slots: SlotAvailability[];
}> {
  if (!isDateInBookingRange(dateStr)) {
    throw new BookingError("INVALID_DATE", 400);
  }

  const doctor = await prisma.doctor.findFirst({
    where: { id: doctorId, isActive: true },
    select: { id: true },
  });

  if (!doctor) {
    throw new BookingError("DOCTOR_NOT_FOUND", 404);
  }

  const sunday = isSunday(dateStr);
  if (sunday) {
    return {
      date: dateStr,
      isSunday: true,
      slots: TIME_SLOTS.map((time) => ({ time, status: "past" })),
    };
  }

  const booked = await prisma.appointment.findMany({
    where: {
      doctorId,
      appointmentDate: dateStr,
      status: { not: "CANCELLED" },
    },
    select: { slotTime: true },
  });

  const bookedSet = new Set(booked.map((b) => b.slotTime));
  const nowMs = Date.now();

  const slots: SlotAvailability[] = TIME_SLOTS.map((time) => {
    if (isSlotInPast(dateStr, time, nowMs)) {
      return { time, status: "past" };
    }
    if (bookedSet.has(time)) {
      return { time, status: "booked" };
    }
    return { time, status: "free" };
  });

  return { date: dateStr, isSunday: false, slots };
}

function generateTicketCode(digits: number = 4): string {
  const min = Math.pow(10, digits - 1);
  const max = Math.pow(10, digits);
  const num = crypto.randomInt(min, max);
  return `NV-${num}`;
}

export interface CreateAppointmentInput {
  doctorId: string;
  appointmentDate: string;
  slotTime: string;
  patientName: string;
  patientPhone: string;
  note?: string;
  source?: BookingSource;
  telegramChatId?: string;
}

export async function createAppointment(input: CreateAppointmentInput) {
  const {
    doctorId,
    appointmentDate,
    slotTime,
    patientName,
    note,
    source = "WEB",
    telegramChatId,
  } = input;
  const patientPhone = normalizeUzPhone(input.patientPhone);

  if (!isDateInBookingRange(appointmentDate)) {
    throw new BookingError("INVALID_DATE", 400);
  }
  if (isSunday(appointmentDate)) {
    throw new BookingError("SUNDAY_CLOSED", 400);
  }
  if (!isValidSlot(slotTime)) {
    throw new BookingError("INVALID_SLOT", 400);
  }
  if (isSlotInPast(appointmentDate, slotTime)) {
    throw new BookingError("SLOT_IN_PAST", 400);
  }

  await ensurePartialUniqueIndex();

  const created = await prisma.$transaction(
    async (tx) => {
      // Serialize concurrent attempts for the exact same doctor+date+slot in PostgreSQL
      const lockKey = `${doctorId}:${appointmentDate}:${slotTime}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      const doctor = await tx.doctor.findFirst({
        where: { id: doctorId, isActive: true },
      });
      if (!doctor) {
        throw new BookingError("DOCTOR_NOT_FOUND", 404);
      }

      const existingSlot = await tx.appointment.findFirst({
        where: {
          doctorId,
          appointmentDate,
          slotTime,
          status: { not: "CANCELLED" },
        },
        select: { id: true },
      });

      if (existingSlot) {
        throw new BookingError("SLOT_TAKEN", 409);
      }

      // Anti-spam limit: max 1 active booking per phone per doctor on a date, max 2 total per day
      const sameDayPhoneBookings = await tx.appointment.findMany({
        where: {
          patientPhone,
          appointmentDate,
          status: { not: "CANCELLED" },
        },
        select: { doctorId: true },
      });

      if (sameDayPhoneBookings.some((b) => b.doctorId === doctorId)) {
        throw new BookingError("PHONE_LIMIT_DOCTOR", 409);
      }
      if (sameDayPhoneBookings.length >= 2) {
        throw new BookingError("PHONE_LIMIT_DAILY", 409);
      }

      // Retry on rare NV-XXXX ticket code collision
      for (let attempt = 0; attempt < 8; attempt++) {
        const code = generateTicketCode(attempt < 6 ? 4 : 5);
        try {
          return await tx.appointment.create({
            data: {
              code,
              doctorId,
              appointmentDate,
              slotTime,
              patientName: patientName.trim(),
              patientPhone,
              note,
              source,
              telegramChatId,
              status: "PENDING",
            },
            include: {
              doctor: true,
            },
          });
        } catch (err) {
          if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
            const target = JSON.stringify(err.meta?.target ?? "");
            if (target.includes("code")) {
              continue; // retry code generation
            }
            throw new BookingError("SLOT_TAKEN", 409);
          }
          const msg = err instanceof Error ? err.message : "";
          if (msg.includes("appointments_active_slot_unique") || msg.includes("23505")) {
            throw new BookingError("SLOT_TAKEN", 409);
          }
          throw err;
        }
      }

      throw new Error("Failed to allocate unique ticket code.");
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted }
  );

  // Fire-and-forget admin Telegram notification (never fails booking)
  void notifyAdminBookingEvent({
    type: "CREATED",
    code: created.code,
    doctorName: created.doctor.nameUz,
    room: created.doctor.room,
    date: created.appointmentDate,
    slotTime: created.slotTime,
    patientName: created.patientName,
    patientPhone: created.patientPhone,
    source: created.source,
  });

  return created;
}

export async function getAppointmentByCode(rawCode: string) {
  const code = rawCode.trim().toUpperCase();
  if (!/^NV-\d{4,6}$/.test(code)) {
    return null;
  }

  return prisma.appointment.findUnique({
    where: { code },
    include: { doctor: true },
  });
}

export async function cancelAppointmentByPatient(rawCode: string, rawPhone: string) {
  const code = rawCode.trim().toUpperCase();
  const phone = normalizeUzPhone(rawPhone);

  const existing = await prisma.appointment.findUnique({
    where: { code },
    include: { doctor: true },
  });

  if (!existing) {
    throw new BookingError("TICKET_NOT_FOUND", 404);
  }
  if (existing.patientPhone !== phone) {
    throw new BookingError("PHONE_MISMATCH", 403);
  }
  if (existing.status === "ARRIVED") {
    throw new BookingError("CANNOT_CANCEL_ARRIVED", 409);
  }
  if (existing.status === "CANCELLED") {
    return existing;
  }

  const updated = await prisma.appointment.update({
    where: { id: existing.id },
    data: { status: "CANCELLED" },
    include: { doctor: true },
  });

  void notifyAdminBookingEvent({
    type: "CANCELLED",
    code: updated.code,
    doctorName: updated.doctor.nameUz,
    room: updated.doctor.room,
    date: updated.appointmentDate,
    slotTime: updated.slotTime,
    patientName: updated.patientName,
    patientPhone: updated.patientPhone,
    source: updated.source,
  });

  return updated;
}
