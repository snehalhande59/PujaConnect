import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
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
  private managerUserIds = new Set<string>();

  constructor(private readonly prisma: PrismaService) {}

  private async isAuthorizedPanditManager(userId: string, role?: string): Promise<boolean> {
    if (role === 'ADMIN') return true;
    if (this.managerUserIds.has(userId)) return true;
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    const demoEmail = (process.env.PANDIT_DEMO_EMAIL || 'pandit@devsutra.in').toLowerCase().trim();
    return Boolean(user?.email && user.email.toLowerCase().trim() === demoEmail);
  }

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

    const [notifications, totalPandits, activePandits, pendingVerification, inactivePandits] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      this.prisma.panditProfile.count({ where: { user: { isDeleted: false } } }),
      this.prisma.panditProfile.count({ where: { user: { isDeleted: false, isActive: true } } }),
      this.prisma.panditProfile.count({ where: { verificationStatus: 'PENDING', user: { isDeleted: false } } }),
      this.prisma.panditProfile.count({ where: { user: { isDeleted: false, isActive: false } } }),
    ]);

    const canManage = await this.isAuthorizedPanditManager(userId);
    return {
      pandit: {
        id: profile.id,
        userId: profile.userId,
        fullName: profile.fullName,
        city: profile.city,
        state: profile.state,
        experienceYears: profile.experienceYears,
        languages: profile.languages,
        specializations: profile.specializations,
        serviceAreas: profile.serviceAreas,
        bio: profile.bio,
        verificationStatus: profile.verificationStatus,
        isAvailable: profile.isAvailable,
        canManagePandits: canManage,
      },
      counts: {
        ...counts,
        totalPandits: canManage ? totalPandits : 1,
        activePandits: canManage ? activePandits : 1,
        pendingVerification: canManage ? pendingVerification : 0,
        inactivePandits: canManage ? inactivePandits : 0,
      },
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

  // --- PANDIT MANAGEMENT MODULE (ROLE-RESTRICTED) ---
  async listAllPandits(
    userId: string,
    role: string,
    query: {
      search?: string;
      city?: string;
      specialization?: string;
      verificationStatus?: string;
      isActive?: string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
      page?: number;
      limit?: number;
    },
  ) {
    const allowed = await this.isAuthorizedPanditManager(userId, role);
    if (!allowed) {
      throw new ForbiddenException('You do not have Pandit Management permission.');
    }

    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(query.limit || 20)));

    const where: any = { user: { isDeleted: false } };
    if (query.city?.trim()) {
      where.city = { contains: query.city.trim(), mode: 'insensitive' };
    }
    if (query.verificationStatus && query.verificationStatus !== 'ALL') {
      where.verificationStatus = query.verificationStatus;
    }
    if (query.isActive === 'true' || query.isActive === 'false') {
      where.user.isActive = query.isActive === 'true';
    }
    if (query.specialization?.trim()) {
      where.specializations = { has: query.specialization.trim() };
    }
    if (query.search?.trim()) {
      const s = query.search.trim();
      where.OR = [
        { fullName: { contains: s, mode: 'insensitive' } },
        { city: { contains: s, mode: 'insensitive' } },
        { user: { email: { contains: s, mode: 'insensitive' } } },
        { user: { phoneNumber: { contains: s, mode: 'insensitive' } } },
      ];
    }

    const orderField = ['fullName', 'experienceYears', 'city', 'createdAt'].includes(query.sortBy || '')
      ? (query.sortBy as string)
      : 'createdAt';
    const orderDir = query.sortOrder === 'asc' ? 'asc' : 'desc';

    const [total, rows] = await Promise.all([
      this.prisma.panditProfile.count({ where }),
      this.prisma.panditProfile.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, phoneNumber: true, isActive: true, createdAt: true } },
          _count: { select: { bookings: true, reviewsReceived: true } },
        },
        orderBy: { [orderField]: orderDir },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      total,
      page,
      limit,
      items: rows.map((p) => ({
        id: p.id,
        userId: p.userId,
        fullName: p.fullName,
        avatarUrl: p.avatarUrl,
        email: p.user?.email || '',
        phoneNumber: p.user?.phoneNumber || '',
        city: p.city,
        state: p.state,
        serviceAreas: p.serviceAreas,
        experienceYears: p.experienceYears,
        languages: p.languages,
        specializations: p.specializations,
        bio: p.bio,
        verificationStatus: p.verificationStatus,
        rejectionReason: p.rejectionReason,
        isAvailable: p.isAvailable,
        isActive: p.user?.isActive ?? true,
        averageRating: Number(p.averageRating || 0),
        totalReviews: p._count?.reviewsReceived ?? p.totalReviews,
        assignedBookingsCount: p._count?.bookings ?? 0,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })),
    };
  }

  async getPanditDetails(userId: string, role: string, panditId: string) {
    const p = await this.prisma.panditProfile.findUnique({
      where: { id: panditId },
      include: {
        user: { select: { id: true, email: true, phoneNumber: true, isActive: true, createdAt: true } },
        reviewsReceived: { orderBy: { createdAt: 'desc' }, take: 10 },
        _count: { select: { bookings: true, reviewsReceived: true } },
      },
    });
    if (!p) throw new NotFoundException('Pandit not found');

    const allowed = (await this.isAuthorizedPanditManager(userId, role)) || p.userId === userId;
    if (!allowed) {
      throw new ForbiddenException('Access denied to this Pandit record');
    }

    const completedCount = await this.prisma.booking.count({
      where: { panditProfileId: p.id, status: 'COMPLETED' },
    });

    return {
      id: p.id,
      userId: p.userId,
      fullName: p.fullName,
      avatarUrl: p.avatarUrl,
      email: p.user?.email || '',
      phoneNumber: p.user?.phoneNumber || '',
      city: p.city,
      state: p.state,
      serviceAreas: p.serviceAreas,
      experienceYears: p.experienceYears,
      languages: p.languages,
      specializations: p.specializations,
      bio: p.bio,
      verificationStatus: p.verificationStatus,
      rejectionReason: p.rejectionReason,
      isAvailable: p.isAvailable,
      isActive: p.user?.isActive ?? true,
      averageRating: Number(p.averageRating || 0),
      totalReviews: p._count?.reviewsReceived ?? p.totalReviews,
      assignedBookingsCount: p._count?.bookings ?? 0,
      completedBookingsCount: completedCount,
      reviews: p.reviewsReceived,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  }

  async createPandit(userId: string, role: string, dto: any) {
    const allowed = await this.isAuthorizedPanditManager(userId, role);
    if (!allowed) {
      throw new ForbiddenException('Only authorized Pandit Managers or Admin can add a new Pandit.');
    }

    const email = String(dto.email || '').toLowerCase().trim();
    const phoneNumber = String(dto.phoneNumber || '').trim();
    const fullName = String(dto.fullName || '').trim();
    const city = String(dto.city || '').trim();
    const state = String(dto.state || '').trim();

    if (!fullName || !email || !city || !state) {
      throw new BadRequestException('Full Name, Email, City, and State are required.');
    }

    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [{ email }, ...(phoneNumber ? [{ phoneNumber }] : [])],
      },
    });
    if (existing) {
      throw new ConflictException('A user with this email or mobile number already exists.');
    }

    const tempPassword = String(dto.password || '').trim() || `DevSutra@${Math.floor(1000 + Math.random() * 9000)}`;
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    const createdUser = await this.prisma.user.create({
      data: {
        email,
        phoneNumber: phoneNumber || null,
        passwordHash,
        role: 'PANDIT',
        isActive: dto.isActive !== false,
        panditProfile: {
          create: {
            fullName,
            avatarUrl: dto.avatarUrl || null,
            experienceYears: Math.max(0, Number(dto.experienceYears || 1)),
            languages: Array.isArray(dto.languages)
              ? dto.languages
              : String(dto.languages || 'Hindi, Marathi')
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
            specializations: Array.isArray(dto.specializations)
              ? dto.specializations
              : String(dto.specializations || 'Satyanarayan Puja')
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
            city,
            state,
            serviceAreas: Array.isArray(dto.serviceAreas)
              ? dto.serviceAreas
              : String(dto.serviceAreas || city)
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
            bio: dto.bio || null,
            verificationStatus: 'PENDING',
            isAvailable: true,
          },
        },
      },
      include: { panditProfile: true },
    });

    // Personal welcome notification for the newly created Pandit (never include passwords!)
    await this.prisma.notification.create({
      data: {
        userId: createdUser.id,
        title: 'Welcome to DevSutra!',
        message:
          'Your Pandit account has been created successfully. Your account is pending Admin verification. Please complete your profile and verification process.',
        type: 'SYSTEM',
        link: '/pandit/dashboard',
      },
    });

    return {
      id: createdUser.panditProfile?.id,
      userId: createdUser.id,
      fullName: createdUser.panditProfile?.fullName,
      email: createdUser.email,
      verificationStatus: createdUser.panditProfile?.verificationStatus,
    };
  }

  async updatePandit(userId: string, role: string, panditId: string, dto: any) {
    const p = await this.prisma.panditProfile.findUnique({
      where: { id: panditId },
      include: { user: true },
    });
    if (!p) throw new NotFoundException('Pandit not found');

    const isManager = await this.isAuthorizedPanditManager(userId, role);
    if (!isManager && p.userId !== userId) {
      throw new ForbiddenException('You can only edit your own Pandit profile.');
    }

    const updated = await this.prisma.panditProfile.update({
      where: { id: panditId },
      data: {
        fullName: dto.fullName !== undefined ? String(dto.fullName).trim() : p.fullName,
        avatarUrl: dto.avatarUrl !== undefined ? dto.avatarUrl : p.avatarUrl,
        experienceYears:
          dto.experienceYears !== undefined ? Math.max(0, Number(dto.experienceYears)) : p.experienceYears,
        languages:
          dto.languages !== undefined
            ? Array.isArray(dto.languages)
              ? dto.languages
              : String(dto.languages)
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
            : p.languages,
        specializations:
          dto.specializations !== undefined
            ? Array.isArray(dto.specializations)
              ? dto.specializations
              : String(dto.specializations)
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
            : p.specializations,
        city: dto.city !== undefined ? String(dto.city).trim() : p.city,
        state: dto.state !== undefined ? String(dto.state).trim() : p.state,
        serviceAreas:
          dto.serviceAreas !== undefined
            ? Array.isArray(dto.serviceAreas)
              ? dto.serviceAreas
              : String(dto.serviceAreas)
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
            : p.serviceAreas,
        bio: dto.bio !== undefined ? dto.bio : p.bio,
        isAvailable: dto.isAvailable !== undefined ? Boolean(dto.isAvailable) : p.isAvailable,
      },
    });

    if (dto.phoneNumber !== undefined && dto.phoneNumber !== p.user?.phoneNumber) {
      await this.prisma.user.update({
        where: { id: p.userId },
        data: { phoneNumber: dto.phoneNumber ? String(dto.phoneNumber).trim() : null },
      });
    }

    // Personal notification to the affected Pandit
    await this.prisma.notification.create({
      data: {
        userId: p.userId,
        title: 'Profile Updated',
        message: 'Your DevSutra Pandit profile has been updated.',
        type: 'SYSTEM',
        link: '/pandit/dashboard',
      },
    });

    return updated;
  }

  async togglePanditActive(userId: string, role: string, panditId: string, isActive: boolean) {
    const allowed = await this.isAuthorizedPanditManager(userId, role);
    if (!allowed) {
      throw new ForbiddenException('Only authorized Pandit Managers or Admin can change account status.');
    }
    const p = await this.prisma.panditProfile.findUnique({ where: { id: panditId } });
    if (!p) throw new NotFoundException('Pandit not found');

    await this.prisma.user.update({
      where: { id: p.userId },
      data: { isActive },
    });

    await this.prisma.notification.create({
      data: {
        userId: p.userId,
        title: isActive ? 'Account Activated' : 'Account Deactivated',
        message: isActive
          ? 'Your DevSutra Pandit account has been activated.'
          : 'Your DevSutra Pandit account has been deactivated by an authorized manager.',
        type: 'SYSTEM',
        link: '/pandit/dashboard',
      },
    });

    return { id: p.id, isActive };
  }

  async setManagerPermission(panditId: string, allow: boolean) {
    const p = await this.prisma.panditProfile.findUnique({ where: { id: panditId } });
    if (!p) throw new NotFoundException('Pandit not found');
    if (allow) this.managerUserIds.add(p.userId);
    else this.managerUserIds.delete(p.userId);
    return { panditId: p.id, userId: p.userId, canManagePandits: allow };
  }
}
