import { NextRequest, NextResponse } from "next/server";
import { BookingError, cancelAppointmentByPatient } from "@/lib/booking";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { cancelByPatientSchema } from "@/lib/validation";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`ticket_cancel:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const { code } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = cancelByPatientSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "INVALID_PHONE";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  try {
    const updated = await cancelAppointmentByPatient(code, parsed.data.patientPhone);
    return NextResponse.json({
      appointment: {
        code: updated.code,
        status: updated.status,
      },
    });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.code }, { status: error.status });
    }
    console.error("POST /api/appointments/[code]/cancel error:", error);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
