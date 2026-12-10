import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

interface BookingChatSession {
  startedAt: number;
  messages: Array<{
    id: string;
    senderId: string;
    senderRole: 'PANDIT' | 'CUSTOMER';
    message: string;
    createdAt: string;
  }>;
}

@Injectable()
export class PanditDashboardService {
  private chatSessions = new Map<string, BookingChatSession>();
  private panditPosts = new Map<string, any[]>();

  constructor(private readonly prisma: PrismaService) {}

  private async getPanditProfileByUserId(userId: string) {
    const profile = await this.prisma.panditProfile.findUnique({
      where: { userId },
    });
    if (!profile) throw new ForbiddenException('Pandit profile not found for this account');
    return profile;
  }

  private sanitizeBookingForPandit(b: any) {
    const customerName = b.customerProfile?.fullName || 'Devotee';
    const customerPhone = b.customerProfile?.user?.phoneNumber || '';
    const addressParts = [
      b.addressLine1,
      b.addressLine2,
      b.landmark,
      b.city,
      b.state,
      b.pincode,
    ].filter(Boolean);
    return {
      id: b.id,
      bookingNumber: b.bookingNumber,
      status: b.status,
      bookingDate: b.pujaDate || b.createdAt,
      timeSlot: b.pujaTimeSlot || 'Morning',
      specialInstructions: b.specialInstructions || '',
      puja: b.puja
        ? {
            id: b.puja.id,
            title: b.puja.title,
            description: b.puja.description,
            durationMinutes: b.puja.durationMinutes,
            requiredSamagri: b.puja.requiredSamagri,
          }
        : null,
      customer: {
        fullName: customerName,
        phoneNumber: customerPhone,
        preferredLanguage: b.customerProfile?.preferredLanguage || 'Hindi / Marathi',
      },
      address: {
        line1: b.addressLine1 || '',
        line2: b.addressLine2 || '',
        city: b.city || '',
        state: b.state || '',
        pincode: b.pincode || '',
        fullAddress: addressParts.join(', '),
        mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressParts.join(', '))}`,
      },
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
    };
  }

  async getOverview(userId: string) {
    const profile = await this.getPanditProfileByUserId(userId);
    const bookings = await this.prisma.booking.findMany({
      where: { panditProfileId: profile.id },
      include: {
        puja: true,
        customerProfile: { include: { user: { select: { phoneNumber: true } } } },
      },
      orderBy: { createdAt: 'asc' },
    });

    const todayStr = new Date().toISOString().slice(0, 10);
    const counts = {
      totalAssigned: bookings.length,
      pendingAcceptance: bookings.filter((b) => b.status === 'PENDING').length,
      upcoming: bookings.filter((b) => ['CONFIRMED', 'PENDING'].includes(b.status)).length,
      today: bookings.filter((b) => b.createdAt && new Date(b.createdAt).toISOString().slice(0, 10) === todayStr).length,
      inProgress: bookings.filter((b) => b.status === 'IN_PROGRESS').length,
      completed: bookings.filter((b) => b.status === 'COMPLETED').length,
      cancelled: bookings.filter((b) => b.status === 'CANCELLED').length,
      averageRating: 4.8,
    };

    const notifications = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    return {
      pandit: {
        id: profile.id,
        fullName: profile.fullName,
        city: profile.city,
        verificationStatus: profile.verificationStatus,
      },
      counts,
      todaySchedule: bookings
        .filter((b) => b.createdAt && new Date(b.createdAt).toISOString().slice(0, 10) === todayStr)
        .map((b) => this.sanitizeBookingForPandit(b)),
      upcomingAssignments: bookings
        .filter((b) => ['PENDING', 'CONFIRMED', 'IN_PROGRESS'].includes(b.status))
        .slice(0, 8)
        .map((b) => this.sanitizeBookingForPandit(b)),
      recentNotifications: notifications,
    };
  }

  async getAssignedBookings(userId: string, status?: string) {
    const profile = await this.getPanditProfileByUserId(userId);
    const where: any = { panditProfileId: profile.id };
    if (status && status !== 'ALL') where.status = status;

    const bookings = await this.prisma.booking.findMany({
      where,
      include: {
        puja: true,
        customerProfile: { include: { user: { select: { phoneNumber: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { items: bookings.map((b) => this.sanitizeBookingForPandit(b)) };
  }

  async getBookingDetail(userId: string, bookingId: string) {
    const profile = await this.getPanditProfileByUserId(userId);
    const b = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        puja: true,
        customerProfile: { include: { user: { select: { phoneNumber: true } } } },
      },
    });
    if (!b) throw new NotFoundException('Booking not found');
    if (b.panditProfileId !== profile.id) {
      throw new ForbiddenException('You are not assigned to this booking');
    }
    return this.sanitizeBookingForPandit(b);
  }

  async updateBookingStatus(userId: string, bookingId: string, status: string, reason?: string) {
    const profile = await this.getPanditProfileByUserId(userId);
    const b = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { customerProfile: true, puja: true },
    });
    if (!b) throw new NotFoundException('Booking not found');
    if (b.panditProfileId !== profile.id) {
      throw new ForbiddenException('You are not assigned to this booking');
    }

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: status as any },
    });

    if (b.customerProfile?.userId) {
      await this.prisma.notification.create({
        data: {
          userId: b.customerProfile.userId,
          title: `Puja Booking ${status}`,
          message: `Pt. ${profile.fullName} updated your ${b.puja?.title || 'Puja'} status to ${status}${reason ? ` (${reason})` : ''}.`,
          type: 'BOOKING_UPDATE',
        },
      });
    }

    return { id: updated.id, status: updated.status };
  }

  private getRemainingSeconds(session: BookingChatSession) {
    const elapsed = Math.floor((Date.now() - session.startedAt) / 1000);
    return Math.max(0, 60 - elapsed);
  }

  async getOrStartBookingChat(userId: string, bookingId: string, role: string) {
    const b = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        panditProfile: true,
        customerProfile: { include: { user: { select: { id: true, phoneNumber: true } } } },
      },
    });
    if (!b) throw new NotFoundException('Booking not found');

    const isPandit = b.panditProfile?.userId === userId;
    const isCustomer = b.customerProfile?.user?.id === userId;
    if (!isPandit && !isCustomer && role !== 'ADMIN') {
      throw new ForbiddenException('Unauthorized for this booking chat');
    }

    let session = this.chatSessions.get(bookingId);
    if (!session) {
      session = { startedAt: Date.now(), messages: [] };
      this.chatSessions.set(bookingId, session);
    }

    const remainingSeconds = this.getRemainingSeconds(session);
    const rawPhone = String(b.customerProfile?.user?.phoneNumber || '').replace(/\D/g, '');
    const intlPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const prefill = encodeURIComponent(
      `Namaste, I am your assigned Pandit from DevSutra regarding your Puja booking. Booking ID: ${b.bookingNumber || b.id}. I am contacting you regarding your scheduled Puja.`,
    );

    return {
      bookingId: b.id,
      bookingNumber: b.bookingNumber,
      remainingSeconds,
      expired: remainingSeconds === 0,
      messages: session.messages,
      whatsappUrl: intlPhone ? `https://wa.me/${intlPhone}?text=${prefill}` : null,
    };
  }

  async sendBookingChatMessage(userId: string, bookingId: string, message: string, role: string) {
    const b = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        panditProfile: true,
        customerProfile: { include: { user: { select: { id: true } } } },
      },
    });
    if (!b) throw new NotFoundException('Booking not found');

    const isPandit = b.panditProfile?.userId === userId;
    const isCustomer = b.customerProfile?.user?.id === userId;
    if (!isPandit && !isCustomer) {
      throw new ForbiddenException('Unauthorized for this booking chat');
    }

    let session = this.chatSessions.get(bookingId);
    if (!session) {
      session = { startedAt: Date.now(), messages: [] };
      this.chatSessions.set(bookingId, session);
    }

    const remainingSeconds = this.getRemainingSeconds(session);
    if (remainingSeconds <= 0) {
      throw new ForbiddenException('Your free 1-minute chat session has ended. Please continue on WhatsApp.');
    }

    const msg = {
      id: `chat-${Date.now()}`,
      senderId: userId,
      senderRole: (isPandit ? 'PANDIT' : 'CUSTOMER') as 'PANDIT' | 'CUSTOMER',
      message,
      createdAt: new Date().toISOString(),
    };
    session.messages.push(msg);
    return { message: msg, remainingSeconds };
  }

  async getReviews(userId: string) {
    const profile = await this.getPanditProfileByUserId(userId);
    const reviews = await this.prisma.review.findMany({
      where: { panditProfileId: profile.id },
      orderBy: { createdAt: 'desc' },
    });
    return { items: reviews };
  }

  async getNotifications(userId: string) {
    const [unreadCount, items] = await Promise.all([
      this.prisma.notification.count({ where: { userId, isRead: false } }),
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
    ]);
    return { unreadCount, items };
  }

  async markNotificationRead(userId: string, id: string) {
    const notif = await this.prisma.notification.findUnique({ where: { id } });
    if (!notif || notif.userId !== userId) {
      throw new ForbiddenException('Notification not found or access denied');
    }
    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  async markAllNotificationsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  async getMyPosts(userId: string) {
    return { items: this.panditPosts.get(userId) || [] };
  }

  async createPost(userId: string, dto: { title: string; category: string; content: string; status?: string }) {
    const list = this.panditPosts.get(userId) || [];
    const post = {
      id: `ppost-${Date.now()}`,
      title: dto.title,
      category: dto.category || 'Spiritual Articles',
      content: dto.content,
      status: dto.status === 'PENDING_APPROVAL' ? 'PENDING_APPROVAL' : 'DRAFT',
      createdAt: new Date().toISOString(),
    };
    list.unshift(post);
    this.panditPosts.set(userId, list);
    return post;
  }
}
