import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { SpiritualController } from './spiritual.controller';
import { SpiritualService } from './spiritual.service';

@Module({
  imports: [PrismaModule],
  controllers: [SpiritualController],
  providers: [SpiritualService],
  exports: [SpiritualService],
})
export class SpiritualModule {}
