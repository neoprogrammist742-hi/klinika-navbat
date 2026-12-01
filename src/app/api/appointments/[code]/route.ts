import { NextRequest, NextResponse } from "next/server";
import { getAppointmentByCode } from "@/lib/booking";
import { maskPhoneForPublic } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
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
        patientName: appointment.patientName,
        maskedPhone: maskPhoneForPublic(appointment.patientPhone),
        note: appointment.note,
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
