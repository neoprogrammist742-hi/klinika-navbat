import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addDaysToDateStr, getTashkentNow } from "@/lib/time";
import { SiteHeader } from "@/components/SiteHeader";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    redirect("/admin/login");
  }

  const doctors = await prisma.doctor.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      nameUz: true,
      nameRu: true,
      specialtyUz: true,
      specialtyRu: true,
      room: true,
    },
  });

  const { date: todayDate } = getTashkentNow();
  const tomorrowDate = addDaysToDateStr(todayDate, 1);

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 sm:pt-8">
        <AdminDashboard
          doctors={doctors}
          todayDate={todayDate}
          tomorrowDate={tomorrowDate}
        />
      </main>
    </div>
  );
}
