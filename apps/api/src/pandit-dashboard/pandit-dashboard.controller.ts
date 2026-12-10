import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PanditDashboardService } from './pandit-dashboard.service';

@Controller('pandit-dashboard')
@UseGuards(JwtAuthGuard)
export class PanditDashboardController {
  constructor(private readonly service: PanditDashboardService) {}

  @UseGuards(RolesGuard)
  @Roles('PANDIT')
  @Get('overview')
  getOverview(@Req() req: any) {
    return this.service.getOverview(req.user.userId);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT')
  @Get('bookings')
  getAssignedBookings(@Req() req: any, @Query('status') status?: string) {
    return this.service.getAssignedBookings(req.user.userId, status);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT')
  @Get('bookings/:id')
  getBookingDetail(@Req() req: any, @Param('id') id: string) {
    return this.service.getBookingDetail(req.user.userId, id);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT')
  @Patch('bookings/:id/status')
  updateBookingStatus(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { status: string; reason?: string },
  ) {
    return this.service.updateBookingStatus(req.user.userId, id, body.status, body.reason);
  }

  @Get('bookings/:id/chat')
  getOrStartChat(@Req() req: any, @Param('id') id: string) {
    return this.service.getOrStartBookingChat(req.user.userId, id, req.user.role);
  }

  @Post('bookings/:id/chat/messages')
  sendChatMessage(@Req() req: any, @Param('id') id: string, @Body() body: { message: string }) {
    return this.service.sendBookingChatMessage(req.user.userId, id, body.message, req.user.role);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT')
  @Get('reviews')
  getReviews(@Req() req: any) {
    return this.service.getReviews(req.user.userId);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT')
  @Get('notifications')
  getNotifications(@Req() req: any) {
    return this.service.getNotifications(req.user.userId);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT')
  @Patch('notifications/:id/read')
  markNotificationRead(@Req() req: any, @Param('id') id: string) {
    return this.service.markNotificationRead(req.user.userId, id);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT')
  @Patch('notifications/read-all')
  markAllNotificationsRead(@Req() req: any) {
    return this.service.markAllNotificationsRead(req.user.userId);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT')
  @Get('posts')
  getMyPosts(@Req() req: any) {
    return this.service.getMyPosts(req.user.userId);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT')
  @Post('posts')
  createPost(@Req() req: any, @Body() body: { title: string; category: string; content: string; status?: string }) {
    return this.service.createPost(req.user.userId, body);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT', 'ADMIN')
  @Get('pandits')
  listAllPandits(@Req() req: any, @Query() query: any) {
    return this.service.listAllPandits(req.user.userId, req.user.role, query);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT', 'ADMIN')
  @Get('pandits/:id')
  getPanditDetails(@Req() req: any, @Param('id') id: string) {
    return this.service.getPanditDetails(req.user.userId, req.user.role, id);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT', 'ADMIN')
  @Post('pandits')
  createPandit(@Req() req: any, @Body() body: any) {
    return this.service.createPandit(req.user.userId, req.user.role, body);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT', 'ADMIN')
  @Patch('pandits/:id')
  updatePandit(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.service.updatePandit(req.user.userId, req.user.role, id, body);
  }

  @UseGuards(RolesGuard)
  @Roles('PANDIT', 'ADMIN')
  @Patch('pandits/:id/active')
  togglePanditActive(@Req() req: any, @Param('id') id: string, @Body() body: { isActive: boolean }) {
    return this.service.togglePanditActive(req.user.userId, req.user.role, id, Boolean(body.isActive));
  }

  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @Patch('pandits/:id/manager-permission')
  setManagerPermission(@Param('id') id: string, @Body() body: { allow: boolean }) {
    return this.service.setManagerPermission(id, Boolean(body.allow));
  }
}
