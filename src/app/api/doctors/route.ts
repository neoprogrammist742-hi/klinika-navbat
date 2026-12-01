import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const doctors = await prisma.doctor.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        slug: true,
        nameUz: true,
        nameRu: true,
        specialtyUz: true,
        specialtyRu: true,
        bioUz: true,
        bioRu: true,
        room: true,
        experienceYears: true,
        avatarColor: true,
      },
    });
    return NextResponse.json({ doctors });
  } catch (error) {
    console.error("GET /api/doctors error:", error);
    return NextResponse.json(
      { error: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
