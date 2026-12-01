import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  ParseUUIDPipe,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { AvailabilityService } from './availability.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Availability')
@Controller('availability')
export class AvailabilityController {
  constructor(
    private readonly availabilityService: AvailabilityService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('pandit/:panditId')
  @ApiOperation({ summary: 'Get real slot availability for a Pandit on a specific date' })
  @ApiQuery({ name: 'date', required: false, example: '2026-12-05' })
  async getPanditAvailability(
    @Param('panditId', ParseUUIDPipe) panditId: string,
    @Query('date') date?: string,
  ) {
    const targetDate = date || new Date().toISOString().split('T')[0];
    return this.availabilityService.getPanditAvailabilityForDate(panditId, targetDate);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PANDIT)
  @ApiOperation({ summary: 'Get authenticated Pandit schedule & blocked slots' })
  async getMySchedule(@CurrentUser() user: any) {
    const pandit = await this.prisma.panditProfile.findUnique({ where: { userId: user.id } });
    if (!pandit) throw new NotFoundException('Pandit profile not found.');
    return this.availabilityService.getPanditSchedule(pandit.id);
  }

  @Post('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PANDIT)
  @ApiOperation({ summary: 'Add or block an availability slot for authenticated Pandit' })
  async upsertMySchedule(@CurrentUser() user: any, @Body() body: any) {
    const pandit = await this.prisma.panditProfile.findUnique({ where: { userId: user.id } });
    if (!pandit) throw new NotFoundException('Pandit profile not found.');
    return this.availabilityService.upsertScheduleSlot(pandit.id, body);
  }

  @Delete('me/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PANDIT)
  @ApiOperation({ summary: 'Delete an availability slot belonging to authenticated Pandit' })
  async deleteMySchedule(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const pandit = await this.prisma.panditProfile.findUnique({ where: { userId: user.id } });
    if (!pandit) throw new NotFoundException('Pandit profile not found.');
    return this.availabilityService.deleteScheduleSlot(id, pandit.id);
  }
}
