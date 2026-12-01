import { NextRequest, NextResponse } from "next/server";
import { BookingError, getDoctorSlots } from "@/lib/booking";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const doctorId = searchParams.get("doctorId") ?? "";
  const date = searchParams.get("date") ?? "";

  if (!doctorId || !date) {
    return NextResponse.json(
      { error: "MISSING_PARAMS" },
      { status: 400 }
    );
  }

  try {
    const result = await getDoctorSlots(doctorId, date);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.code }, { status: error.status });
    }
    console.error("GET /api/slots error:", error);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
