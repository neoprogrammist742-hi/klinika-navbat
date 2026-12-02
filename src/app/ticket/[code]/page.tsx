import Link from "next/link";
import { notFound } from "next/navigation";
import { getAppointmentByCode } from "@/lib/booking";
import {
  maskPatientNameForPublic,
  maskPhoneForPublic,
} from "@/lib/validation";
import { SiteHeader } from "@/components/SiteHeader";
import { TicketCard } from "@/components/TicketCard";

export const dynamic = "force-dynamic";

export default async function TicketPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const appointment = await getAppointmentByCode(code);

  if (!appointment) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 sm:pt-10">
        <div className="no-print mb-4 mx-auto max-w-lg">
          <Link
            href="/"
            className="text-xs font-medium text-ink-muted hover:text-ink"
          >
            ← KlinikaNavbat
          </Link>
        </div>

        <TicketCard
          initialTicket={{
            code: appointment.code,
            appointmentDate: appointment.appointmentDate,
            slotTime: appointment.slotTime,
            patientName: maskPatientNameForPublic(appointment.patientName),
            maskedPhone: maskPhoneForPublic(appointment.patientPhone),
            status: appointment.status,
            source: appointment.source,
            doctor: {
              id: appointment.doctor.id,
              nameUz: appointment.doctor.nameUz,
              nameRu: appointment.doctor.nameRu,
              specialtyUz: appointment.doctor.specialtyUz,
              specialtyRu: appointment.doctor.specialtyRu,
              room: appointment.doctor.room,
              avatarColor: appointment.doctor.avatarColor,
            },
          }}
        />
      </main>
    </div>
  );
}
