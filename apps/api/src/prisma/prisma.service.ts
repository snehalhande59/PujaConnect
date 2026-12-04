import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('PostgreSQL database connected successfully via Prisma');

      // Ensure critical tables exist gracefully
      try {
        await this.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "BookingStatusHistory" (
            "id" TEXT NOT NULL,
            "bookingId" TEXT NOT NULL,
            "fromStatus" "BookingStatus",
            "toStatus" "BookingStatus" NOT NULL,
            "action" TEXT NOT NULL,
            "changedBy" TEXT NOT NULL,
            "reason" TEXT,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "BookingStatusHistory_pkey" PRIMARY KEY ("id")
          );
        `);
      } catch (sqlErr: any) {
        this.logger.warn(`Notice initializing BookingStatusHistory table: ${sqlErr?.message || sqlErr}`);
      }

      // Ensure Maharashtra Puja Catalogue columns & tables exist gracefully
      try {
        await this.$executeRawUnsafe(`
          ALTER TABLE "PujaCategory"
            ADD COLUMN IF NOT EXISTS "nameMr" TEXT,
            ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0;
        `);
        await this.$executeRawUnsafe(`
          ALTER TABLE "Puja"
            ADD COLUMN IF NOT EXISTS "titleMr" TEXT,
            ADD COLUMN IF NOT EXISTS "purpose" TEXT,
            ADD COLUMN IF NOT EXISTS "appropriateTithi" TEXT,
            ADD COLUMN IF NOT EXISTS "suitableWeekday" TEXT,
            ADD COLUMN IF NOT EXISTS "nakshatraYoga" TEXT,
            ADD COLUMN IF NOT EXISTS "flowersLeavesFruits" TEXT,
            ADD COLUMN IF NOT EXISTS "kalashHavanMaterials" TEXT,
            ADD COLUMN IF NOT EXISTS "clothingRitualItems" TEXT,
            ADD COLUMN IF NOT EXISTS "sankalpProcedure" TEXT,
            ADD COLUMN IF NOT EXISTS "aartiNaivedya" TEXT,
            ADD COLUMN IF NOT EXISTS "gurujiRequirements" TEXT,
            ADD COLUMN IF NOT EXISTS "homePujaInstructions" TEXT,
            ADD COLUMN IF NOT EXISTS "regionalVariations" TEXT,
            ADD COLUMN IF NOT EXISTS "precautions" TEXT,
            ADD COLUMN IF NOT EXISTS "sourceReference" TEXT,
            ADD COLUMN IF NOT EXISTS "traditionScope" TEXT,
            ADD COLUMN IF NOT EXISTS "requiresGurujiVerification" BOOLEAN NOT NULL DEFAULT false;
        `);
        await this.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "PujaSamagriItem" (
            "id" UUID NOT NULL DEFAULT gen_random_uuid(),
            "pujaId" UUID NOT NULL,
            "name" TEXT NOT NULL,
            "nameMr" TEXT,
            "quantity" DECIMAL(10,2) NOT NULL,
            "unit" TEXT NOT NULL,
            "category" TEXT,
            "estimatedPrice" DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            "isOptional" BOOLEAN NOT NULL DEFAULT false,
            "sortOrder" INTEGER NOT NULL DEFAULT 0,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "PujaSamagriItem_pkey" PRIMARY KEY ("id"),
            CONSTRAINT "PujaSamagriItem_pujaId_fkey" FOREIGN KEY ("pujaId") REFERENCES "Puja"("id") ON DELETE CASCADE ON UPDATE CASCADE
          );
          CREATE INDEX IF NOT EXISTS "PujaSamagriItem_pujaId_idx" ON "PujaSamagriItem"("pujaId");
        `);
        await this.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "PujaMantra" (
            "id" UUID NOT NULL DEFAULT gen_random_uuid(),
            "pujaId" UUID NOT NULL,
            "title" TEXT NOT NULL,
            "sanskritDevanagari" TEXT NOT NULL,
            "marathiMeaning" TEXT NOT NULL,
            "sortOrder" INTEGER NOT NULL DEFAULT 0,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "PujaMantra_pkey" PRIMARY KEY ("id"),
            CONSTRAINT "PujaMantra_pujaId_fkey" FOREIGN KEY ("pujaId") REFERENCES "Puja"("id") ON DELETE CASCADE ON UPDATE CASCADE
          );
          CREATE INDEX IF NOT EXISTS "PujaMantra_pujaId_idx" ON "PujaMantra"("pujaId");
        `);
        await this.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "PujaVidhiStep" (
            "id" UUID NOT NULL DEFAULT gen_random_uuid(),
            "pujaId" UUID NOT NULL,
            "stepNumber" INTEGER NOT NULL,
            "title" TEXT NOT NULL,
            "titleMr" TEXT,
            "description" TEXT NOT NULL,
            "descriptionMr" TEXT,
            "durationMinutes" INTEGER NOT NULL DEFAULT 5,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "PujaVidhiStep_pkey" PRIMARY KEY ("id"),
            CONSTRAINT "PujaVidhiStep_pujaId_fkey" FOREIGN KEY ("pujaId") REFERENCES "Puja"("id") ON DELETE CASCADE ON UPDATE CASCADE
          );
          CREATE INDEX IF NOT EXISTS "PujaVidhiStep_pujaId_idx" ON "PujaVidhiStep"("pujaId");
        `);
      } catch (sqlErr: any) {
        this.logger.warn(`Notice initializing Puja catalogue schema: ${sqlErr?.message || sqlErr}`);
      }
    } catch (err: any) {
      this.logger.warn(`PostgreSQL connection postponed or pending database setup: ${err.message}`);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
