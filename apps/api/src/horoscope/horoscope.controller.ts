import {
  Controller,
  Get,
  Put,
  Post,
  Delete,
  Body,
  Param,
  Query,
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
    summary: 'Get authenticated customer personalized My Horoscope, Kundali summary, and chart-backed pooja + gemstone recommendations',
  })
  async getMyHoroscope(@CurrentUser() user: any, @Query('lang') lang?: string) {
    return this.horoscopeService.getMyHoroscope(user.id, lang);
  }

  @Post('translate')
  @ApiOperation({ summary: 'Translate horoscope or UI strings into target language (mr, hi, gu, en) via Gemini AI' })
  async translateStrings(
    @Body() body: { texts: string[]; targetLang: string },
  ) {
    return this.horoscopeService.translateDynamicTexts(body?.texts || [], body?.targetLang || 'en');
  }

  @Put('birth-details')
  @ApiOperation({
    summary: 'Save or update authenticated customer birth details and recalculate real Vedic Kundali',
  })
  async saveBirthDetails(
    @CurrentUser() user: any,
    @Body() body: SaveBirthDetailsDto,
    @Query('lang') lang?: string,
  ) {
    await this.horoscopeService.saveBirthDetails(user.id, body);
    return this.horoscopeService.getMyHoroscope(user.id, lang);
  }

  @Post('recommendations/:logId/select')
  @ApiOperation({ summary: 'Track when customer selects a recommended pooja' })
  async selectRecommendation(
    @CurrentUser() user: any,
    @Param('logId', ParseUUIDPipe) logId: string,
  ) {
    return this.horoscopeService.markRecommendationSelected(user.id, logId);
  }

  @Post('kundali-matching')
  @ApiOperation({ summary: 'Calculate genuine 36-Guna Ashtakoot Kundali Matching for two persons and save report' })
  async calculateKundaliMatching(@CurrentUser() user: any, @Body() body: any) {
    return this.horoscopeService.calculateAndSaveKundaliMatching(user.id, body);
  }

  @Get('kundali-matching/history')
  @ApiOperation({ summary: 'List saved Kundali Matching reports for the authenticated customer' })
  async getKundaliMatchingHistory(@CurrentUser() user: any) {
    return this.horoscopeService.getKundaliMatchingHistory(user.id);
  }

  @Delete('kundali-matching/:id')
  @ApiOperation({ summary: 'Delete a saved Kundali Matching report' })
  async deleteKundaliMatchingReport(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.horoscopeService.deleteKundaliMatchingReport(user.id, id);
  }

  @Post('palm-reading')
  @ApiOperation({ summary: 'Analyze uploaded Left and Right palm photos and save reading for customer' })
  async analyzePalmReading(@CurrentUser() user: any, @Body() body: any) {
    return this.horoscopeService.analyzeAndSavePalmReading(user.id, body);
  }

  @Get('palm-reading/history')
  @ApiOperation({ summary: 'List saved Palm Reading reports for the authenticated customer' })
  async getPalmReadingHistory(@CurrentUser() user: any) {
    return this.horoscopeService.getPalmReadingHistory(user.id);
  }

  @Post('daily-sms/dispatch')
  @ApiOperation({ summary: 'Dispatch personalized daily horoscope SMS to opted-in customers with verified mobile numbers' })
  async dispatchDailyHoroscopeSms(@CurrentUser() user: any) {
    return this.horoscopeService.dispatchDailyHoroscopeSmsForCustomer(user.id);
  }

  @Get('daily-sms/logs')
  @ApiOperation({ summary: 'Get daily horoscope SMS delivery tracking logs for the authenticated customer' })
  async getDailySmsLogs(@CurrentUser() user: any) {
    return this.horoscopeService.getDailySmsLogs(user.id);
  }
}
