import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { SpiritualService } from './spiritual.service';

@Controller('spiritual')
export class SpiritualController {
  constructor(private readonly spiritualService: SpiritualService) {}

  @UseGuards(JwtAuthGuard)
  @Get('journey')
  getMyJourney(@Req() req: any, @Query('status') status?: string) {
    return this.spiritualService.getMySpiritualJourney(req.user.userId, status);
  }

  @UseGuards(JwtAuthGuard)
  @Post('pandit-chat/start')
  startPanditChat(@Req() req: any, @Body() body: { panditId: string; message?: string }) {
    return this.spiritualService.startPanditChat(req.user.userId, body.panditId, body.message || '');
  }

  @UseGuards(JwtAuthGuard)
  @Get('pandit-chat/my')
  getMyChats(@Req() req: any) {
    return this.spiritualService.getMyPanditChats(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('pandit-chat/:ticketId/messages')
  getChatMessages(@Req() req: any, @Param('ticketId') ticketId: string) {
    const isAdmin = req.user.role === 'ADMIN';
    return this.spiritualService.getChatMessages(req.user.userId, ticketId, isAdmin);
  }

  @UseGuards(JwtAuthGuard)
  @Post('pandit-chat/:ticketId/messages')
  sendChatMessage(@Req() req: any, @Param('ticketId') ticketId: string, @Body() body: { message: string }) {
    const isAdmin = req.user.role === 'ADMIN';
    return this.spiritualService.sendChatMessage(req.user.userId, ticketId, body.message, isAdmin);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Get('admin/pandit-inbox')
  getAdminInbox() {
    return this.spiritualService.getAdminPanditInbox();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Patch('admin/pandit-inbox/:ticketId/status')
  updateInboxStatus(
    @Param('ticketId') ticketId: string,
    @Body() body: { status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' },
  ) {
    return this.spiritualService.updateInboxStatus(ticketId, body.status);
  }

  @Get('temples')
  getTemples(@Query('city') city?: string, @Query('search') search?: string) {
    return this.spiritualService.getPublishedTemples(city, search);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Get('admin/temples')
  getAllTemplesAdmin() {
    return this.spiritualService.getAllTemplesAdmin();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Post('admin/temples')
  createTemple(@Body() body: any) {
    return this.spiritualService.createTemple(body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Patch('admin/temples/:id')
  updateTemple(@Param('id') id: string, @Body() body: any) {
    return this.spiritualService.updateTemple(id, body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Delete('admin/temples/:id')
  deleteTemple(@Param('id') id: string) {
    return this.spiritualService.deleteTemple(id);
  }

  @Get('festivals')
  getFestivals(@Query('type') type?: string) {
    return this.spiritualService.getPublishedFestivals(type);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Post('admin/festivals')
  createFestival(@Body() body: any) {
    return this.spiritualService.createFestival(body);
  }
}
