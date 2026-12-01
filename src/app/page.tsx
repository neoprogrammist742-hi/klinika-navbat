import { prisma } from "@/lib/prisma";
import { getBookableDays, getDefaultOpenDate } from "@/lib/time";
import { SiteHeader } from "@/components/SiteHeader";
import { BookingFlow } from "@/components/BookingFlow";

export const dynamic = "force-dynamic";

export default async function HomePage() {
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

  const bookableDays = getBookableDays(14);
  const initialDate = getDefaultOpenDate();

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 sm:pt-8">
        {doctors.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <h1 className="text-lg font-bold text-ink">KlinikaNavbat</h1>
            <p className="mt-2 text-sm text-ink-muted">
              Shifokorlar ro&apos;yxati hali kiritilmagan. Iltimos,{" "}
              <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs">
                npm run db:seed
              </code>{" "}
              buyrug&apos;ini bajaring.
            </p>
          </div>
        ) : (
          <BookingFlow
            doctors={doctors}
            bookableDays={bookableDays}
            initialDate={initialDate}
          />
        )}
      </main>
    </div>
  );
}
