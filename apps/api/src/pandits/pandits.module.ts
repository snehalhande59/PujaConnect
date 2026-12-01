import { Module } from '@nestjs/common';
import { PanditsController } from './pandits.controller';
import { PanditsService } from './pandits.service';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { AvailabilityModule } from '../availability/availability.module';

@Module({
  imports: [PrismaModule, AuthModule, AvailabilityModule],
  controllers: [PanditsController],
  providers: [PanditsService],
  exports: [PanditsService],
})
export class PanditsModule {}
