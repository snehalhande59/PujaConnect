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
}
