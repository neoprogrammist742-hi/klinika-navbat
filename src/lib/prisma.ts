import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  partialIndexReady: Promise<void> | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * Ensures the PostgreSQL partial unique index exists even if the database
 * was initialized with `prisma db push` instead of `prisma migrate deploy`.
 */
export async function ensurePartialUniqueIndex(): Promise<void> {
  if (!globalForPrisma.partialIndexReady) {
    globalForPrisma.partialIndexReady = prisma
      .$executeRawUnsafe(
        `
        CREATE UNIQUE INDEX IF NOT EXISTS "appointments_active_slot_unique"
        ON "appointments" ("doctor_id", "appointment_date", "slot_time")
        WHERE "status" <> 'CANCELLED';
        `
      )
      .then(() => undefined)
      .catch((err: unknown) => {
        globalForPrisma.partialIndexReady = undefined;
        throw err;
      });
  }
  return globalForPrisma.partialIndexReady;
}
