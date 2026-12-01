import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { HoroscopeService } from './horoscope.service';
import { HoroscopeController } from './horoscope.controller';

@Module({
  imports: [PrismaModule],
  controllers: [HoroscopeController],
  providers: [HoroscopeService],
  exports: [HoroscopeService],
})
export class HoroscopeModule {}
