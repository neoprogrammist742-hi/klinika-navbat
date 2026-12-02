import { NextRequest, NextResponse } from "next/server";
import { BookingError, createAppointment } from "@/lib/booking";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createBookingSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`book:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "VALIDATION_ERROR";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  try {
    const appointment = await createAppointment({
      ...parsed.data,
      source: "WEB",
    });

    return NextResponse.json(
      {
        appointment: {
          code: appointment.code,
          appointmentDate: appointment.appointmentDate,
          slotTime: appointment.slotTime,
          patientName: appointment.patientName,
          status: appointment.status,
          doctor: {
            id: appointment.doctor.id,
            nameUz: appointment.doctor.nameUz,
            nameRu: appointment.doctor.nameRu,
            specialtyUz: appointment.doctor.specialtyUz,
            specialtyRu: appointment.doctor.specialtyRu,
            room: appointment.doctor.room,
          },
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.code }, { status: error.status });
    }
    console.error("POST /api/appointments error:", error);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
