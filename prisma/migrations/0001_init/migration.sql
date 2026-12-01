-- CreateEnum
CREATE TYPE "AppointmentStatus" AS ENUM ('PENDING', 'ARRIVED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "BookingSource" AS ENUM ('WEB', 'TELEGRAM');

-- CreateTable
CREATE TABLE "doctors" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name_uz" TEXT NOT NULL,
    "name_ru" TEXT NOT NULL,
    "specialty_uz" TEXT NOT NULL,
    "specialty_ru" TEXT NOT NULL,
    "bio_uz" TEXT NOT NULL,
    "bio_ru" TEXT NOT NULL,
    "room" TEXT NOT NULL,
    "experience_years" INTEGER NOT NULL,
    "avatar_color" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "doctors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "doctor_id" TEXT NOT NULL,
    "appointment_date" VARCHAR(10) NOT NULL,
    "slot_time" VARCHAR(5) NOT NULL,
    "patient_name" TEXT NOT NULL,
    "patient_phone" TEXT NOT NULL,
    "note" TEXT,
    "source" "BookingSource" NOT NULL DEFAULT 'WEB',
    "telegram_chat_id" TEXT,
    "status" "AppointmentStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telegram_sessions" (
    "chat_id" TEXT NOT NULL,
    "lang" VARCHAR(2) NOT NULL DEFAULT 'uz',
    "step" TEXT NOT NULL DEFAULT 'IDLE',
    "doctor_id" TEXT,
    "appointment_date" VARCHAR(10),
    "slot_time" VARCHAR(5),
    "patient_name" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "telegram_sessions_pkey" PRIMARY KEY ("chat_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "doctors_slug_key" ON "doctors"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "appointments_code_key" ON "appointments"("code");

-- CreateIndex
CREATE INDEX "appointments_appointment_date_doctor_id_idx" ON "appointments"("appointment_date", "doctor_id");

-- CreateIndex
CREATE INDEX "appointments_patient_phone_appointment_date_idx" ON "appointments"("patient_phone", "appointment_date");

-- Partial Unique Index: prevents double-booking the same doctor+date+slot concurrently,
-- while automatically freeing the slot if an appointment is CANCELLED.
CREATE UNIQUE INDEX "appointments_active_slot_unique"
ON "appointments" ("doctor_id", "appointment_date", "slot_time")
WHERE "status" <> 'CANCELLED';

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE CASCADE;
