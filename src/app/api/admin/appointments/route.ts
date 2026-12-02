import { NextRequest, NextResponse } from "next/server";
import { AppointmentStatus, Prisma } from "@prisma/client";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const VALID_STATUSES = new Set<string>(["PENDING", "ARRIVED", "CANCELLED"]);

export async function GET(request: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date")?.trim() || "";
  const doctorId = searchParams.get("doctorId")?.trim().slice(0, 64) || "";
  const status = searchParams.get("status")?.trim() || "";
  const q = (searchParams.get("q")?.trim() || "").slice(0, 80);

  const baseWhere: Prisma.AppointmentWhereInput = {};
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    baseWhere.appointmentDate = date;
  }
  if (doctorId && /^[a-zA-Z0-9_-]{1,64}$/.test(doctorId)) {
    baseWhere.doctorId = doctorId;
  }
  if (q) {
    baseWhere.OR = [
      { code: { contains: q, mode: "insensitive" } },
      { patientName: { contains: q, mode: "insensitive" } },
      { patientPhone: { contains: q, mode: "insensitive" } },
    ];
  }

  const listWhere: Prisma.AppointmentWhereInput = { ...baseWhere };
  if (status && VALID_STATUSES.has(status)) {
    listWhere.status = status as AppointmentStatus;
  }

  try {
    const [appointments, grouped] = await Promise.all([
      prisma.appointment.findMany({
        where: listWhere,
        include: {
          doctor: {
            select: {
              id: true,
              nameUz: true,
              nameRu: true,
              specialtyUz: true,
              specialtyRu: true,
              room: true,
            },
          },
        },
        orderBy: [
          { appointmentDate: "asc" },
          { slotTime: "asc" },
          { createdAt: "desc" },
        ],
        take: 200,
      }),
      prisma.appointment.groupBy({
        by: ["status"],
        where: baseWhere,
        _count: { _all: true },
      }),
    ]);

    const stats = {
      total: 0,
      pending: 0,
      arrived: 0,
      cancelled: 0,
    };

    for (const row of grouped) {
      const count = row._count._all;
      stats.total += count;
      if (row.status === "PENDING") stats.pending = count;
      if (row.status === "ARRIVED") stats.arrived = count;
      if (row.status === "CANCELLED") stats.cancelled = count;
    }

    return NextResponse.json({ appointments, stats });
  } catch (error) {
    console.error("GET /api/admin/appointments error:", error);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
