import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { HoroscopeService } from './horoscope.service';
import { SaveBirthDetailsDto } from './dto/save-birth-details.dto';

@ApiTags('Horoscope & Kundali')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.CUSTOMER)
@Controller('horoscope')
export class HoroscopeController {
  constructor(private readonly horoscopeService: HoroscopeService) {}

  @Get('me')
  @ApiOperation({
    summary: 'Get authenticated customer personalized My Horoscope, Kundali summary, and chart-backed pooja recommendations',
  })
  async getMyHoroscope(@CurrentUser() user: any) {
    return this.horoscopeService.getMyHoroscope(user.id);
  }

  @Put('birth-details')
  @ApiOperation({
    summary: 'Save or update authenticated customer birth details and recalculate real Vedic Kundali',
  })
  async saveBirthDetails(
    @CurrentUser() user: any,
    @Body() body: SaveBirthDetailsDto,
  ) {
    await this.horoscopeService.saveBirthDetails(user.id, body);
    return this.horoscopeService.getMyHoroscope(user.id);
  }

  @Post('recommendations/:logId/select')
  @ApiOperation({ summary: 'Track when customer selects a recommended pooja' })
  async selectRecommendation(
    @CurrentUser() user: any,
    @Param('logId', ParseUUIDPipe) logId: string,
  ) {
    return this.horoscopeService.markRecommendationSelected(user.id, logId);
  }
}
