import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

function loadDotEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadDotEnv();

const prisma = new PrismaClient();

const DOCTORS = [
  {
    slug: "dilnoza-karimova",
    nameUz: "Dr. Dilnoza Karimova",
    nameRu: "Др. Дилноза Каримова",
    specialtyUz: "Terapevt (umumiy amaliyot)",
    specialtyRu: "Терапевт (общая практика)",
    bioUz: "Ichki kasalliklar diagnostikasi, profilaktik ko'rik va davolash rejasi.",
    bioRu: "Диагностика внутренних заболеваний, профилактический осмотр и план лечения.",
    room: "102",
    experienceYears: 11,
    avatarColor: "#0D5C54",
    sortOrder: 1,
  },
  {
    slug: "jasur-rahimov",
    nameUz: "Dr. Jasur Rahimov",
    nameRu: "Др. Жасур Рахимов",
    specialtyUz: "Kardiolog",
    specialtyRu: "Кардиолог",
    bioUz: "EKG tahlili, arterial bosim nazorati va yurak-qon tomir maslahati.",
    bioRu: "Расшифровка ЭКГ, контроль давления и сердечно-сосудистые консультации.",
    room: "204",
    experienceYears: 14,
    avatarColor: "#1D4E6B",
    sortOrder: 2,
  },
  {
    slug: "madina-usmonova",
    nameUz: "Dr. Madina Usmonova",
    nameRu: "Др. Мадина Усмонова",
    specialtyUz: "Pediatr",
    specialtyRu: "Педиатр",
    bioUz: "Bolalar salomatligi, emlash jadvali va mavsumiy shamollash davosi.",
    bioRu: "Детское здоровье, график вакцинации и лечение сезонных простуд.",
    room: "105",
    experienceYears: 9,
    avatarColor: "#7C4D2B",
    sortOrder: 3,
  },
  {
    slug: "sardor-tursunov",
    nameUz: "Dr. Sardor Tursunov",
    nameRu: "Др. Сардор Турсунов",
    specialtyUz: "Nevropatolog",
    specialtyRu: "Невропатолог",
    bioUz: "Bosh og'rig'i, uyqu buzilishi va umurtqa pog'onasi muammolari bo'yicha qabul.",
    bioRu: "Приём по головным болям, нарушениям сна и проблемам позвоночника.",
    room: "208",
    experienceYears: 8,
    avatarColor: "#444B54",
    sortOrder: 4,
  },
];

async function main() {
  // Ensure the partial unique index exists even when schema was synced via `prisma db push`
  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "appointments_active_slot_unique"
    ON "appointments" ("doctor_id", "appointment_date", "slot_time")
    WHERE "status" <> 'CANCELLED';
  `);

  for (const doctor of DOCTORS) {
    await prisma.doctor.upsert({
      where: { slug: doctor.slug },
      update: {
        nameUz: doctor.nameUz,
        nameRu: doctor.nameRu,
        specialtyUz: doctor.specialtyUz,
        specialtyRu: doctor.specialtyRu,
        bioUz: doctor.bioUz,
        bioRu: doctor.bioRu,
        room: doctor.room,
        experienceYears: doctor.experienceYears,
        avatarColor: doctor.avatarColor,
        sortOrder: doctor.sortOrder,
        isActive: true,
      },
      create: doctor,
    });
  }

  console.log(`Seeded ${DOCTORS.length} doctors and verified partial unique index.`);
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
