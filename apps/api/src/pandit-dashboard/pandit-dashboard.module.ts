import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PanditDashboardController } from './pandit-dashboard.controller';
import { PanditDashboardService } from './pandit-dashboard.service';

@Module({
  imports: [PrismaModule],
  controllers: [PanditDashboardController],
  providers: [PanditDashboardService],
})
export class PanditDashboardModule {}
