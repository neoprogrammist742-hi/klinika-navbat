import { NextRequest, NextResponse } from "next/server";
import { getAppointmentByCode } from "@/lib/booking";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  maskPatientNameForPublic,
  maskPhoneForPublic,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`ticket_lookup:${ip}`, 30, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const { code } = await context.params;
  try {
    const appointment = await getAppointmentByCode(code);
    if (!appointment) {
      return NextResponse.json({ error: "TICKET_NOT_FOUND" }, { status: 404 });
    }

    return NextResponse.json({
      appointment: {
        code: appointment.code,
        appointmentDate: appointment.appointmentDate,
        slotTime: appointment.slotTime,
        patientName: maskPatientNameForPublic(appointment.patientName),
        maskedPhone: maskPhoneForPublic(appointment.patientPhone),
        status: appointment.status,
        source: appointment.source,
        createdAt: appointment.createdAt.toISOString(),
        doctor: {
          id: appointment.doctor.id,
          nameUz: appointment.doctor.nameUz,
          nameRu: appointment.doctor.nameRu,
          specialtyUz: appointment.doctor.specialtyUz,
          specialtyRu: appointment.doctor.specialtyRu,
          room: appointment.doctor.room,
          avatarColor: appointment.doctor.avatarColor,
        },
      },
    });
  } catch (error) {
    console.error("GET /api/appointments/[code] error:", error);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
