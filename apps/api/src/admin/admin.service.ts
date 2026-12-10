import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { VerificationStatus, Role, BookingStatus, OrderStatus, PaymentStatus, TicketStatus, TicketPriority, Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { QueryPanditsDto } from './dto/query-pandits.dto';
import { CreatePanditDto } from './dto/create-pandit.dto';
import { UpdatePanditDto } from './dto/update-pandit.dto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Get verification overview statistics for Admin dashboard
   */
  async getPanditStats() {
    const [total, pending, verified, rejected] = await Promise.all([
      this.prisma.panditProfile.count({
        where: { user: { isDeleted: false } },
      }),
      this.prisma.panditProfile.count({
        where: {
          verificationStatus: VerificationStatus.PENDING,
          user: { isDeleted: false },
        },
      }),
      this.prisma.panditProfile.count({
        where: {
          verificationStatus: VerificationStatus.VERIFIED,
          user: { isDeleted: false },
        },
      }),
      this.prisma.panditProfile.count({
        where: {
          verificationStatus: VerificationStatus.REJECTED,
          user: { isDeleted: false },
        },
      }),
    ]);

    return {
      total,
      pending,
      verified,
      rejected,
    };
  }

  /**
   * Get paginated and filtered list of Pandits for Admin management
   */
  async getPandits(query: QueryPanditsDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.PanditProfileWhereInput = {
      user: { isDeleted: false },
    };

    // Filter by verification status
    if (query.status && query.status.toUpperCase() !== 'ALL') {
      const statusUpper = query.status.toUpperCase();
      if (Object.values(VerificationStatus).includes(statusUpper as VerificationStatus)) {
        where.verificationStatus = statusUpper as VerificationStatus;
      }
    }

    // Filter by city
    if (query.city) {
      where.city = { contains: query.city.trim(), mode: 'insensitive' };
    }

    // Search query on name, email or phone number
    if (query.search) {
      const search = query.search.trim();
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
        { user: { phoneNumber: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [total, pandits] = await Promise.all([
      this.prisma.panditProfile.count({ where }),
      this.prisma.panditProfile.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              phoneNumber: true,
              isActive: true,
              createdAt: true,
              updatedAt: true,
            },
          },
          documents: {
            orderBy: { createdAt: 'desc' },
          },
          _count: {
            select: {
              bookings: true,
              reviewsReceived: true,
            },
          },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: pandits,
    };
  }

  /**
   * Get pending Pandits (legacy support)
   */
  async getPendingPandits() {
    return this.prisma.panditProfile.findMany({
      where: {
        verificationStatus: VerificationStatus.PENDING,
        user: {
          isDeleted: false,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phoneNumber: true,
            isActive: true,
            createdAt: true,
          },
        },
        documents: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  /**
   * Get full details of a specific Pandit profile
   */
  async getPanditDetails(id: string) {
    const pandit = await this.prisma.panditProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phoneNumber: true,
            isActive: true,
            createdAt: true,
          },
        },
        documents: {
          orderBy: { createdAt: 'desc' },
        },
        services: {
          include: {
            puja: {
              select: {
                id: true,
                title: true,
                category: { select: { name: true } },
              },
            },
          },
        },
        _count: {
          select: {
            bookings: true,
            reviewsReceived: true,
          },
        },
      },
    });

    if (!pandit) {
      throw new NotFoundException('Pandit profile not found.');
    }

    return pandit;
  }

  /**
   * Approve and verify a Pandit profile
   */
  async verifyPandit(id: string) {
    const pandit = await this.prisma.panditProfile.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!pandit) {
      throw new NotFoundException('Pandit profile not found.');
    }

    if (pandit.verificationStatus === VerificationStatus.VERIFIED) {
      throw new BadRequestException('Pandit is already verified.');
    }

    // 1. Update Pandit profile status
    const updated = await this.prisma.panditProfile.update({
      where: { id },
      data: {
        verificationStatus: VerificationStatus.VERIFIED,
        rejectionReason: null,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phoneNumber: true,
          },
        },
      },
    });

    // 2. Mark all existing documents as verified
    await this.prisma.panditDocument.updateMany({
      where: { panditProfileId: id },
      data: {
        isVerified: true,
        verifiedAt: new Date(),
      },
    });

    // 3. Create notification for the Pandit
    await this.prisma.notification.create({
      data: {
        userId: pandit.userId,
        title: 'Pandit Profile Verified',
        message:
          'Congratulations! Your Vedic Pandit profile has been verified by the DevSutra admin team. You can now receive and accept puja bookings from devotees.',
        type: 'PANDIT_VERIFICATION_APPROVED',
        link: '/pandit/dashboard',
      },
    });

    return updated;
  }

  /**
   * Reject a Pandit application with a mandatory reason
   */
  async rejectPandit(id: string, reason: string) {
    if (!reason || reason.trim().length === 0) {
      throw new BadRequestException('Rejection reason is mandatory.');
    }

    const pandit = await this.prisma.panditProfile.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!pandit) {
      throw new NotFoundException('Pandit profile not found.');
    }

    // Update status to REJECTED and save reason
    const updated = await this.prisma.panditProfile.update({
      where: { id },
      data: {
        verificationStatus: VerificationStatus.REJECTED,
        rejectionReason: reason.trim(),
      },
    });

    // Create notification for the Pandit
    await this.prisma.notification.create({
      data: {
        userId: pandit.userId,
        title: 'Pandit Verification Action Required',
        message: `Your Pandit application requires attention: ${reason.trim()}. Please update your profile or documents and resubmit for review.`,
        type: 'PANDIT_VERIFICATION_REJECTED',
        link: '/pandit/verification',
      },
    });

    return updated;
  }

  /**
   * Admin-Only: Add a new verified Pandit directly to PostgreSQL database
   */
  async createPandit(dto: CreatePanditDto) {
    const fullName = (dto.fullName || `${dto.firstName || ''} ${dto.lastName || ''}`).trim();
    if (!fullName) {
      throw new BadRequestException('Pandit full name is required.');
    }

    const email = dto.email.toLowerCase().trim();
    const phoneNumber = dto.phoneNumber.trim();

    // Check duplicate email
    const existingEmail = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existingEmail) {
      throw new ConflictException('An account with this email address already exists.');
    }

    // Check duplicate phone
    const existingPhone = await this.prisma.user.findFirst({
      where: { phoneNumber },
    });
    if (existingPhone) {
      throw new ConflictException('An account with this mobile number already exists.');
    }

    // Generate secure password hash for account
    const passwordHash = await bcrypt.hash(`Pandit_${Date.now()}`, 10);

    // Create User & PanditProfile with VERIFIED status and isAvailable=true
    const pandit = await this.prisma.panditProfile.create({
      data: {
        fullName,
        avatarUrl: dto.avatarUrl || null,
        experienceYears: dto.experienceYears ?? 1,
        languages: dto.languages && dto.languages.length > 0 ? dto.languages : ['Hindi', 'Sanskrit'],
        specializations: dto.specializations && dto.specializations.length > 0 ? dto.specializations : ['Vedic Puja'],
        city: dto.city.trim(),
        state: dto.state.trim(),
        serviceAreas: dto.serviceAreas && dto.serviceAreas.length > 0 ? dto.serviceAreas : [dto.city.trim()],
        bio: dto.bio || null,
        basePrice: dto.basePrice !== undefined ? new Prisma.Decimal(dto.basePrice) : new Prisma.Decimal(2100),
        verificationStatus: VerificationStatus.VERIFIED,
        isAvailable: dto.isAvailable ?? true,
        user: {
          create: {
            email,
            phoneNumber,
            passwordHash,
            role: Role.PANDIT,
            isActive: true,
          },
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phoneNumber: true,
            isActive: true,
          },
        },
      },
    });

    // Connect Puja services if provided
    if (dto.pujaIds && dto.pujaIds.length > 0) {
      for (const pujaId of dto.pujaIds) {
        await this.prisma.panditService.upsert({
          where: {
            panditProfileId_pujaId: {
              panditProfileId: pandit.id,
              pujaId,
            },
          },
          create: {
            panditProfileId: pandit.id,
            pujaId,
            isActive: true,
          },
          update: {
            isActive: true,
          },
        }).catch(() => {});
      }
    }

    // Personal notification to the newly created Pandit
    try {
      await this.prisma.notification.create({
        data: {
          userId: pandit.userId,
          title: 'Welcome to DevSutra!',
          message:
            pandit.verificationStatus === VerificationStatus.VERIFIED
              ? 'Your DevSutra Pandit account has been created and verified by Admin.'
              : 'Your DevSutra Pandit account has been created. Your account is pending Admin verification.',
          type: 'SYSTEM',
          link: '/pandit/dashboard',
        },
      });
    } catch {}

    return pandit;
  }

  /**
   * Admin-Only: Edit Pandit details
   */
  async updatePandit(id: string, dto: UpdatePanditDto) {
    const pandit = await this.prisma.panditProfile.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!pandit) {
      throw new NotFoundException('Pandit profile not found.');
    }

    // Update User email / phone / isActive if provided
    const userUpdates: any = {};
    if (dto.email && dto.email.toLowerCase().trim() !== pandit.user.email) {
      const email = dto.email.toLowerCase().trim();
      const existing = await this.prisma.user.findUnique({ where: { email } });
      if (existing && existing.id !== pandit.userId) {
        throw new ConflictException('Email already in use by another user.');
      }
      userUpdates.email = email;
    }
    if (dto.phoneNumber && dto.phoneNumber.trim() !== pandit.user.phoneNumber) {
      const phone = dto.phoneNumber.trim();
      const existing = await this.prisma.user.findFirst({ where: { phoneNumber: phone } });
      if (existing && existing.id !== pandit.userId) {
        throw new ConflictException('Mobile number already in use by another user.');
      }
      userUpdates.phoneNumber = phone;
    }
    if (dto.isActive !== undefined) {
      userUpdates.isActive = dto.isActive;
    }

    if (Object.keys(userUpdates).length > 0) {
      await this.prisma.user.update({
        where: { id: pandit.userId },
        data: userUpdates,
      });
    }

    // Update PanditProfile fields
    const profileUpdates: any = {};
    const fullName = dto.fullName || (dto.firstName || dto.lastName ? `${dto.firstName || ''} ${dto.lastName || ''}`.trim() : undefined);
    if (fullName) profileUpdates.fullName = fullName.trim();
    if (dto.avatarUrl !== undefined) profileUpdates.avatarUrl = dto.avatarUrl;
    if (dto.experienceYears !== undefined) profileUpdates.experienceYears = dto.experienceYears;
    if (dto.languages) profileUpdates.languages = dto.languages;
    if (dto.specializations) profileUpdates.specializations = dto.specializations;
    if (dto.city) profileUpdates.city = dto.city.trim();
    if (dto.state) profileUpdates.state = dto.state.trim();
    if (dto.serviceAreas) profileUpdates.serviceAreas = dto.serviceAreas;
    if (dto.bio !== undefined) profileUpdates.bio = dto.bio;
    if (dto.basePrice !== undefined) profileUpdates.basePrice = new Prisma.Decimal(dto.basePrice);
    if (dto.isAvailable !== undefined) profileUpdates.isAvailable = dto.isAvailable;

    const updated = await this.prisma.panditProfile.update({
      where: { id },
      data: profileUpdates,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phoneNumber: true,
            isActive: true,
          },
        },
        services: {
          include: {
            puja: true,
          },
        },
      },
    });

    if (dto.pujaIds) {
      await this.prisma.panditService.deleteMany({ where: { panditProfileId: id } });
      for (const pujaId of dto.pujaIds) {
        await this.prisma.panditService.create({
          data: {
            panditProfileId: id,
            pujaId,
            isActive: true,
          },
        }).catch(() => {});
      }
    }

    // Personal notification to the affected Pandit
    try {
      await this.prisma.notification.create({
        data: {
          userId: pandit.userId,
          title: 'Profile Updated',
          message: 'Your DevSutra Pandit profile has been updated by Admin.',
          type: 'SYSTEM',
          link: '/pandit/dashboard',
        },
      });
    } catch {}

    return updated;
  }

  /**
   * Admin-Only: Deactivate or Delete a Pandit
   */
  async deletePandit(id: string) {
    const pandit = await this.prisma.panditProfile.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!pandit) {
      throw new NotFoundException('Pandit profile not found.');
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: pandit.userId },
        data: {
          isActive: false,
          isDeleted: true,
          deletedAt: new Date(),
        },
      }),
      this.prisma.panditProfile.update({
        where: { id },
        data: {
          isAvailable: false,
          verificationStatus: VerificationStatus.SUSPENDED,
        },
      }),
    ]);

    return { success: true, message: 'Pandit has been successfully deactivated.' };
  }

  /**
   * Admin-Only: View full booking history for a specific Pandit
   */
  async getPanditBookings(id: string) {
    const pandit = await this.prisma.panditProfile.findUnique({
      where: { id },
    });

    if (!pandit) {
      throw new NotFoundException('Pandit profile not found.');
    }

    return this.prisma.booking.findMany({
      where: { panditProfileId: id },
      include: {
        customerProfile: {
          include: {
            user: { select: { email: true, phoneNumber: true } },
          },
        },
        puja: true,
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get complete live platform analytics and counts for the Admin Dashboard Overview
   */
  async getDashboardStats() {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalCustomers,
      activeCustomers,
      newCustomersThisMonth,
      totalPandits,
      pendingPandits,
      approvedPandits,
      rejectedPandits,
      totalPujas,
      totalPujaKits,
      totalHoroscopeRules,
      totalKundalis,
      totalMatchingReports,
      totalPalmReports,
      totalHoroscopeLogs,
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      totalOrders,
      totalBookings,
      todayBookings,
      pendingBookings,
      confirmedBookings,
      completedBookings,
      cancelledBookings,
      successfulPayments,
      pendingPayments,
      failedPayments,
      refundedPayments,
      paymentsWithAmount,
      allBookingStatsRaw,
      recentBookings,
      recentCustomersRaw,
      recentPandits,
      recentPayments,
      recentStatusHistory,
      totalReviews,
      totalCoupons,
      recentReviews,
      reviewRatingAgg,
      topPanditsRaw,
      popularPujasRaw,
    ] = await Promise.all([
      this.prisma.customerProfile.count({ where: { user: { isDeleted: false } } }),
      this.prisma.customerProfile.count({ where: { user: { isDeleted: false, isActive: true } } }),
      this.prisma.customerProfile.count({ where: { user: { isDeleted: false }, createdAt: { gte: monthStart } } }),
      this.prisma.panditProfile.count({ where: { user: { isDeleted: false } } }),
      this.prisma.panditProfile.count({
        where: { verificationStatus: VerificationStatus.PENDING, user: { isDeleted: false } },
      }),
      this.prisma.panditProfile.count({
        where: { verificationStatus: VerificationStatus.VERIFIED, user: { isDeleted: false } },
      }),
      this.prisma.panditProfile.count({
        where: { verificationStatus: VerificationStatus.REJECTED, user: { isDeleted: false } },
      }),
      this.prisma.puja.count({ where: { isActive: true, isDeleted: false } }),
      this.prisma.pujaKit.count({ where: { isActive: true } }),
      this.prisma.horoscopeRecommendationRule.count({ where: { isActive: true } }),
      this.prisma.customerKundali.count().catch(() => 0),
      this.prisma.kundaliMatchingReport.count().catch(() => 0),
      this.prisma.palmReadingReport.count().catch(() => 0),
      this.prisma.horoscopeRecommendationLog.count().catch(() => 0),
      this.prisma.product.count({ where: { isActive: true, isDeleted: false } }),
      this.prisma.product.count({ where: { isActive: true, isDeleted: false, stockQuantity: { gt: 0, lte: 5 } } }),
      this.prisma.product.count({ where: { isActive: true, isDeleted: false, stockQuantity: { lte: 0 } } }),
      this.prisma.order.count(),
      this.prisma.booking.count(),
      this.prisma.booking.count({ where: { createdAt: { gte: todayStart } } }),
      this.prisma.booking.count({ where: { status: 'PENDING' } }),
      this.prisma.booking.count({ where: { status: 'CONFIRMED' } }),
      this.prisma.booking.count({ where: { status: 'COMPLETED' } }),
      this.prisma.booking.count({ where: { status: 'CANCELLED' } }),
      this.prisma.payment.count({ where: { paymentStatus: 'SUCCESS' } }),
      this.prisma.payment.count({ where: { paymentStatus: 'PENDING' } }),
      this.prisma.payment.count({ where: { paymentStatus: 'FAILED' } }),
      this.prisma.payment.count({ where: { paymentStatus: 'REFUNDED' } }),
      this.prisma.payment.findMany({
        where: { paymentStatus: 'SUCCESS' },
        select: { paymentNumber: true, amount: true, razorpayPaymentId: true, razorpaySignature: true, paymentMethod: true, createdAt: true },
      }),
      this.prisma.booking.findMany({
        select: { createdAt: true, totalAmount: true, status: true },
      }),
      this.prisma.booking.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          customerProfile: {
            include: { user: { select: { email: true, phoneNumber: true } } },
          },
          panditProfile: {
            include: { user: { select: { email: true, phoneNumber: true } } },
          },
          puja: true,
          payments: true,
        },
      }),
      this.prisma.customerProfile.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { email: true, phoneNumber: true, createdAt: true, updatedAt: true, isActive: true } },
          addresses: { orderBy: { isDefault: 'desc' }, take: 1, select: { fullName: true, city: true } },
          _count: { select: { bookings: true } },
        },
      }),
      this.prisma.panditProfile.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { email: true, phoneNumber: true, createdAt: true, isActive: true } },
        },
      }),
      this.prisma.payment.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          booking: {
            include: {
              customerProfile: {
                include: { user: { select: { email: true, phoneNumber: true } } },
              },
              puja: true,
            },
          },
          order: {
            include: {
              customerProfile: {
                include: { user: { select: { email: true, phoneNumber: true } } },
              },
            },
          },
        },
      }),
      this.prisma.bookingStatusHistory.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          booking: {
            include: {
              customerProfile: true,
              panditProfile: true,
              puja: true,
            },
          },
        },
      }).catch(() => []),
      this.prisma.review.count(),
      this.prisma.coupon.count(),
      this.prisma.review.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: {
              email: true,
              customerProfile: { select: { firstName: true, lastName: true } },
            },
          },
          panditProfile: { select: { fullName: true } },
          booking: { select: { puja: { select: { title: true } } } },
        },
      }),
      this.prisma.review.aggregate({
        _avg: { rating: true },
      }),
      this.prisma.panditProfile.findMany({
        where: { user: { isDeleted: false } },
        take: 6,
        orderBy: { bookings: { _count: 'desc' } },
        select: {
          id: true,
          fullName: true,
          city: true,
          averageRating: true,
          verificationStatus: true,
          _count: { select: { bookings: true } },
          bookings: { where: { status: 'COMPLETED' }, select: { id: true } },
        },
      }),
      this.prisma.puja.findMany({
        where: { isActive: true, isDeleted: false },
        take: 6,
        orderBy: { bookings: { _count: 'desc' } },
        select: {
          id: true,
          title: true,
          slug: true,
          basePrice: true,
          category: { select: { name: true } },
          _count: { select: { bookings: true } },
          bookings: { select: { totalAmount: true, status: true } },
        },
      }),
    ]);

    // If database has 0 pujas, automatically seed default catalog and sample bookings
    if (totalPujas === 0) {
      await this.ensureDefaultCatalogAndBookings();
      return this.getDashboardStats();
    }

    // Enrich recentCustomers with verifiable login records from OtpVerification
    const identifiers = recentCustomersRaw
      .flatMap((c) => [c.user?.email, c.user?.phoneNumber])
      .filter((v): v is string => Boolean(v));

    const verifiedLogins =
      identifiers.length > 0
        ? await this.prisma.otpVerification.findMany({
            where: {
              phoneNumber: { in: identifiers },
              isVerified: true,
            },
            orderBy: { createdAt: 'desc' },
          })
        : [];

    const loginMap = new Map<string, { lastLoginAt: Date; method: string }>();
    for (const log of verifiedLogins) {
      if (!loginMap.has(log.phoneNumber)) {
        loginMap.set(log.phoneNumber, {
          lastLoginAt: log.createdAt,
          method:
            log.purpose === 'LOGIN_MOBILE_OTP'
              ? 'MOBILE_OTP'
              : log.purpose === 'LOGIN_PASSWORD'
              ? 'PASSWORD'
              : 'EMAIL_OTP',
        });
      }
    }

    const recentCustomers = recentCustomersRaw.map((c: any) => {
      const login =
        (c.user?.email && loginMap.get(c.user.email)) ||
        (c.user?.phoneNumber && loginMap.get(c.user.phoneNumber)) ||
        null;

      const fallbackTime = c.user?.updatedAt || c.user?.createdAt || c.createdAt;
      const fallbackMethod = c.user?.phoneNumber ? 'MOBILE_OTP' : 'EMAIL_OTP';

      const addrFullName = c.addresses?.[0]?.fullName?.trim();
      const rawFirst = (c.firstName || '').trim();
      const isDefaultDevotee = !rawFirst || rawFirst.toLowerCase() === 'devotee';
      let resolvedFirst = rawFirst || 'Devotee';
      let resolvedLast = (c.lastName || '').trim();
      if (isDefaultDevotee && addrFullName && addrFullName.toLowerCase() !== 'devotee') {
        const parts = addrFullName.split(/\s+/);
        resolvedFirst = parts[0] || 'Devotee';
        resolvedLast = parts.slice(1).join(' ');
      }

      return {
        ...c,
        firstName: resolvedFirst,
        lastName: resolvedLast,
        lastLoginAt: login ? login.lastLoginAt : fallbackTime,
        lastLoginMethod: login ? login.method : fallbackMethod,
      };
    });

    // Strictly exclude unverified dummy test transaction reference (PAY_TEST_123456)
    const verifiedPayments = paymentsWithAmount.filter((p) => {
      const isTest = Boolean(
        p.paymentNumber === 'PAY_TEST_123456' ||
        p.razorpayPaymentId?.toUpperCase().includes('PAY_TEST_123456')
      );
      return !isTest;
    });

    const totalRevenue = verifiedPayments.reduce(
      (sum, p) => sum + Number(p.amount || 0),
      0
    );

    const activePandits = approvedPandits;
    const inactivePandits = Math.max(0, totalPandits - approvedPandits);
    const averageRating = Number(reviewRatingAgg?._avg?.rating || 0).toFixed(1);

    // Real Revenue & Booking Series aggregations from PostgreSQL records
    const buildDailySeries = () => {
      const days: { label: string; revenue: number; bookings: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const dayStr = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        const rev = verifiedPayments
          .filter((p) => p.createdAt.toISOString().slice(0, 10) === dayStr)
          .reduce((s, p) => s + Number(p.amount || 0), 0);
        const bk = allBookingStatsRaw.filter((b) => b.createdAt.toISOString().slice(0, 10) === dayStr).length;
        days.push({ label, revenue: rev, bookings: bk });
      }
      return days;
    };

    const buildWeeklySeries = () => {
      const weeks: { label: string; revenue: number; bookings: number }[] = [];
      for (let w = 5; w >= 0; w--) {
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - w * 7 + 1);
        const start = new Date(end.getTime() - 7 * 86400000);
        const label = `Wk ${6 - w}`;
        const rev = verifiedPayments
          .filter((p) => p.createdAt >= start && p.createdAt < end)
          .reduce((s, p) => s + Number(p.amount || 0), 0);
        const bk = allBookingStatsRaw.filter((b) => b.createdAt >= start && b.createdAt < end).length;
        weeks.push({ label, revenue: rev, bookings: bk });
      }
      return weeks;
    };

    const buildMonthlySeries = () => {
      const months: { label: string; revenue: number; bookings: number }[] = [];
      for (let m = 5; m >= 0; m--) {
        const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
        const nextM = new Date(d.getFullYear(), d.getMonth() + 1, 1);
        const label = d.toLocaleDateString('en-IN', { month: 'short' });
        const rev = verifiedPayments
          .filter((p) => p.createdAt >= d && p.createdAt < nextM)
          .reduce((s, p) => s + Number(p.amount || 0), 0);
        const bk = allBookingStatsRaw.filter((b) => b.createdAt >= d && b.createdAt < nextM).length;
        months.push({ label, revenue: rev, bookings: bk });
      }
      return months;
    };

    const buildYearlySeries = () => {
      const years: { label: string; revenue: number; bookings: number }[] = [];
      for (let y = 2; y >= 0; y--) {
        const yr = now.getFullYear() - y;
        const start = new Date(yr, 0, 1);
        const end = new Date(yr + 1, 0, 1);
        const rev = verifiedPayments
          .filter((p) => p.createdAt >= start && p.createdAt < end)
          .reduce((s, p) => s + Number(p.amount || 0), 0);
        const bk = allBookingStatsRaw.filter((b) => b.createdAt >= start && b.createdAt < end).length;
        years.push({ label: String(yr), revenue: rev, bookings: bk });
      }
      return years;
    };

    const panditPerformance = topPanditsRaw.map((p: any) => ({
      id: p.id,
      fullName: p.fullName,
      city: p.city,
      totalBookings: p._count?.bookings || 0,
      completedBookings: Array.isArray(p.bookings) ? p.bookings.length : 0,
      rating: Number(p.averageRating || 0),
      verificationStatus: p.verificationStatus,
    }));

    const popularPujas = popularPujasRaw.map((p: any) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      categoryName: p.category?.name || 'General',
      bookingsCount: p._count?.bookings || 0,
      revenue: Array.isArray(p.bookings)
        ? p.bookings
            .filter((b: any) => b.status !== 'CANCELLED')
            .reduce((s: number, b: any) => s + Number(b.totalAmount || 0), 0)
        : 0,
    }));

    return {
      customers: {
        total: totalCustomers,
        active: activeCustomers,
        newThisMonth: newCustomersThisMonth,
      },
      pandits: {
        total: totalPandits,
        active: activePandits,
        inactive: inactivePandits,
        pending: pendingPandits,
        approved: approvedPandits,
        rejected: rejectedPandits,
        averageRating,
      },
      pujas: {
        total: totalPujas,
        kitsTotal: totalPujaKits,
        horoscopeServicesTotal: totalHoroscopeRules,
      },
      store: {
        totalProducts,
        totalKits: totalPujaKits,
        totalOrders,
        lowStockCount: lowStockProducts,
        outOfStockCount: outOfStockProducts,
      },
      astrology: {
        kundaliGenerated: totalKundalis,
        horoscopeViews: totalHoroscopeLogs,
        kundaliMatchingRequests: totalMatchingReports,
        myHoroscopeUsage: totalKundalis + totalPalmReports,
        activeRules: totalHoroscopeRules,
      },
      bookings: {
        total: totalBookings,
        todayBookings,
        totalPoojaBookings: totalBookings,
        totalPanditBookings: confirmedBookings + pendingBookings,
        pending: pendingBookings,
        confirmed: confirmedBookings,
        completed: completedBookings,
        cancelled: cancelledBookings,
      },
      revenueSeries: {
        daily: buildDailySeries(),
        weekly: buildWeeklySeries(),
        monthly: buildMonthlySeries(),
        yearly: buildYearlySeries(),
      },
      panditPerformance,
      popularPujas,
      payments: {
        total: successfulPayments + pendingPayments + failedPayments + refundedPayments,
        successful: successfulPayments,
        pending: pendingPayments,
        failed: failedPayments,
        refunded: refundedPayments,
        totalRevenue,
      },
      reviews: {
        total: totalReviews,
        averageRating,
      },
      coupons: {
        total: totalCoupons,
      },
      recentBookings,
      recentCustomers,
      recentPandits,
      recentPayments,
      recentReviews,
      recentActivity: (() => {
        const activityItems: any[] = [];

        for (const c of recentCustomers) {
          activityItems.push({
            id: `cust-${c.id}`,
            type: 'CUSTOMER_REGISTERED',
            title: `Customer Registered: ${c.firstName} ${c.lastName}`.trim(),
            description: `${c.user?.email || 'N/A'}${c.user?.phoneNumber ? ' • ' + c.user.phoneNumber : ''}`,
            timestamp: c.user?.createdAt || c.createdAt,
            metadata: { customerId: c.id, city: c.city, link: '/admin/customers' },
          });
        }

        for (const p of recentPandits) {
          activityItems.push({
            id: `pandit-${p.id}`,
            type: p.verificationStatus === 'VERIFIED' ? 'PANDIT_APPROVED' : 'PANDIT_REGISTERED',
            title: p.verificationStatus === 'VERIFIED' ? `Pandit Verified: Pt. ${p.fullName}` : `Pandit Onboarding: Pt. ${p.fullName}`,
            description: `City: ${p.city} • Experience: ${p.experienceYears || 10}+ Years`,
            timestamp: p.user?.createdAt || p.createdAt,
            metadata: { panditId: p.id, status: p.verificationStatus, link: `/admin/pandits/${p.id}` },
          });
        }

        for (const b of recentBookings) {
          const custName = b.customerProfile ? `${b.customerProfile.firstName} ${b.customerProfile.lastName}`.trim() : 'Devotee';
          const panditName = b.panditProfile ? `Pt. ${b.panditProfile.fullName}` : 'Assigned Scholar';
          const isCancelled = b.status === 'CANCELLED';
          activityItems.push({
            id: `booking-${b.id}`,
            type: isCancelled ? 'BOOKING_CANCELLED' : 'BOOKING_RECORD',
            title: isCancelled
              ? `Booking Cancelled: #${b.bookingNumber || b.id.slice(0, 8)} (${b.puja?.title || 'Ceremony'})`
              : `New Puja Booking: #${b.bookingNumber || b.id.slice(0, 8)} (${b.puja?.title || 'Ceremony'})`,
            description: `Devotee: ${custName} • Pandit: ${panditName} • Dakshina: ₹${Number(b.totalAmount || 0).toLocaleString('en-IN')}`,
            timestamp: b.updatedAt || b.createdAt,
            metadata: { bookingId: b.id, status: b.status, amount: b.totalAmount, link: '/admin/bookings' },
          });
        }

        for (const pay of recentPayments) {
          const isSuccess = pay.paymentStatus === 'SUCCESS';
          activityItems.push({
            id: `pay-${pay.id}`,
            type: isSuccess ? 'PAYMENT_VERIFIED' : 'PAYMENT_RECORD',
            title: `Payment ${pay.paymentStatus}: ₹${Number(pay.amount || 0).toLocaleString('en-IN')}`,
            description: `Txn Ref: ${pay.paymentNumber} • Mode: ${pay.paymentMethod || 'Online UPI'}`,
            timestamp: pay.createdAt,
            metadata: { paymentId: pay.id, status: pay.paymentStatus, amount: pay.amount, link: '/admin/payments' },
          });
        }

        for (const r of recentReviews) {
          const reviewer = r.customer?.customerProfile
            ? `${r.customer.customerProfile.firstName} ${r.customer.customerProfile.lastName}`.trim()
            : ((r as any).authorName || 'Devotee');
          activityItems.push({
            id: `rev-${r.id}`,
            type: 'REVIEW_SUBMITTED',
            title: `⭐ ${r.rating} Star Review from ${reviewer}`,
            description: `"${r.comment || 'Good ritual experience'}" • ${r.panditProfile?.fullName || 'Vedic Ceremony'}`,
            timestamp: r.createdAt,
            metadata: { reviewId: r.id, rating: r.rating, link: '/admin/reviews' },
          });
        }

        for (const h of recentStatusHistory) {
          activityItems.push({
            id: `hist-${h.id}`,
            type: 'STATUS_ACTION',
            title: `Booking #${h.booking?.bookingNumber || ''} ${h.fromStatus ? h.fromStatus + ' ➔ ' : ''}${h.toStatus}`,
            description: `Action: ${h.action} by ${h.changedBy}${h.reason ? ' • Reason: ' + h.reason : ''}`,
            timestamp: h.createdAt,
            metadata: { bookingId: h.bookingId, toStatus: h.toStatus, link: '/admin/bookings' },
          });
        }

        activityItems.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        return activityItems.slice(0, 30);
      })(),
    };
  }

  /**
   * Get all registered customers with search, booking statistics, and verifiable login records
   */
  async getCustomers(query: { search?: string; page?: number; limit?: number }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Number(query.limit) || 20);
    const skip = (page - 1) * limit;

    const where: Prisma.CustomerProfileWhereInput = {
      user: { isDeleted: false },
    };

    if (query.search) {
      const s = query.search.trim();
      where.OR = [
        { firstName: { contains: s, mode: 'insensitive' } },
        { lastName: { contains: s, mode: 'insensitive' } },
        { user: { email: { contains: s, mode: 'insensitive' } } },
        { user: { phoneNumber: { contains: s, mode: 'insensitive' } } },
      ];
    }

    const [total, customers] = await Promise.all([
      this.prisma.customerProfile.count({ where }),
      this.prisma.customerProfile.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              phoneNumber: true,
              isActive: true,
              createdAt: true,
              updatedAt: true,
            },
          },
          addresses: {
            select: { fullName: true, city: true, state: true, pincode: true },
            take: 1,
            orderBy: { createdAt: 'desc' },
          },
          _count: {
            select: { bookings: true, orders: true },
          },
        },
      }),
    ]);

    // Check verifiable historical logins in OtpVerification
    const identifiers = customers
      .flatMap((c) => [c.user?.email, c.user?.phoneNumber])
      .filter((v): v is string => Boolean(v));

    const verifiedLogins =
      identifiers.length > 0
        ? await this.prisma.otpVerification.findMany({
            where: {
              phoneNumber: { in: identifiers },
              isVerified: true,
            },
            orderBy: { createdAt: 'desc' },
          })
        : [];

    const loginMap = new Map<string, { lastLoginAt: Date; method: string }>();
    for (const log of verifiedLogins) {
      if (!loginMap.has(log.phoneNumber)) {
        loginMap.set(log.phoneNumber, {
          lastLoginAt: log.createdAt,
          method:
            log.purpose === 'LOGIN_MOBILE_OTP'
              ? 'MOBILE_OTP'
              : log.purpose === 'LOGIN_PASSWORD'
              ? 'PASSWORD'
              : 'EMAIL_OTP',
        });
      }
    }

    const customersWithLogin = customers.map((c: any) => {
      const login =
        (c.user?.email && loginMap.get(c.user.email)) ||
        (c.user?.phoneNumber && loginMap.get(c.user.phoneNumber)) ||
        null;

      const fallbackTime = c.user?.updatedAt || c.user?.createdAt || c.createdAt;
      const fallbackMethod = c.user?.phoneNumber ? 'MOBILE_OTP' : 'EMAIL_OTP';

      const addressName = c.addresses?.[0]?.fullName?.trim();
      const rawFirst = (c.firstName || '').trim();
      const rawLast = (c.lastName || '').trim();
      const isDefaultDevotee = !rawFirst || rawFirst.toLowerCase() === 'devotee';

      let resolvedFirstName = rawFirst;
      let resolvedLastName = rawLast;

      if (isDefaultDevotee && addressName) {
        const parts = addressName.split(/\s+/);
        resolvedFirstName = parts[0] || 'Devotee';
        resolvedLastName = parts.slice(1).join(' ') || '';
      }

      return {
        ...c,
        firstName: resolvedFirstName,
        lastName: resolvedLastName,
        city: c.city || c.addresses?.[0]?.city || null,
        state: c.state || c.addresses?.[0]?.state || null,
        pincode: c.pincode || c.addresses?.[0]?.pincode || null,
        lastLoginAt: login ? login.lastLoginAt : fallbackTime,
        lastLoginMethod: login ? login.method : fallbackMethod,
      };
    });

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      customers: customersWithLogin,
    };
  }

  /**
   * Get single customer with bookings, addresses, orders, and verified login history
   */
  async getCustomerDetails(id: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phoneNumber: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        addresses: true,
        bookings: {
          orderBy: { createdAt: 'desc' },
          include: {
            puja: true,
            panditProfile: true,
            payments: true,
          },
        },
        orders: {
          orderBy: { createdAt: 'desc' },
          include: {
            orderItems: { include: { product: true } },
            payments: true,
          },
        },
      },
    });

    if (!customer) {
      throw new NotFoundException(`Customer '${id}' not found.`);
    }

    const identifiers = [customer.user?.email, customer.user?.phoneNumber].filter(
      (v): v is string => Boolean(v),
    );

    const loginHistory =
      identifiers.length > 0
        ? await this.prisma.otpVerification.findMany({
            where: {
              phoneNumber: { in: identifiers },
              isVerified: true,
            },
            orderBy: { createdAt: 'desc' },
            take: 20,
            select: {
              id: true,
              phoneNumber: true,
              purpose: true,
              createdAt: true,
            },
          })
        : [];

    return {
      ...customer,
      loginHistory: loginHistory.map((l) => ({
        id: l.id,
        timestamp: l.createdAt,
        method: l.purpose === 'LOGIN_PASSWORD' ? 'PASSWORD' : 'EMAIL_OTP',
        channel: l.phoneNumber,
      })),
      lastLoginAt: loginHistory[0]?.createdAt || null,
      lastLoginMethod: loginHistory[0]
        ? loginHistory[0].purpose === 'LOGIN_PASSWORD'
          ? 'PASSWORD'
          : 'EMAIL_OTP'
        : null,
    };
  }

  /**
   * Update customer profile and active status
   */
  async updateCustomer(id: string, data: any) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!customer) {
      throw new NotFoundException(`Customer '${id}' not found.`);
    }

    const updated = await this.prisma.customerProfile.update({
      where: { id },
      data: {
        firstName: data.firstName !== undefined ? data.firstName.trim() : customer.firstName,
        lastName: data.lastName !== undefined ? data.lastName.trim() : customer.lastName,
        city: data.city !== undefined ? data.city : customer.city,
        state: data.state !== undefined ? data.state : customer.state,
        pincode: data.pincode !== undefined ? data.pincode : customer.pincode,
        user: {
          update: {
            isActive: data.isActive !== undefined ? Boolean(data.isActive) : customer.user.isActive,
            phoneNumber: data.phoneNumber !== undefined ? data.phoneNumber.trim() : customer.user.phoneNumber,
          },
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phoneNumber: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });

    return updated;
  }

  /**
   * Get all bookings across the platform with filtering
   */
  async getBookings(query: {
    status?: string;
    search?: string;
    date?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.BookingWhereInput = {};

    if (query.status && query.status.toUpperCase() !== 'ALL') {
      where.status = query.status.toUpperCase() as any;
    }

    if (query.search) {
      const s = query.search.trim();
      where.OR = [
        { bookingNumber: { contains: s, mode: 'insensitive' } },
        { city: { contains: s, mode: 'insensitive' } },
        { customerProfile: { firstName: { contains: s, mode: 'insensitive' } } },
        { customerProfile: { lastName: { contains: s, mode: 'insensitive' } } },
        { panditProfile: { fullName: { contains: s, mode: 'insensitive' } } },
        { puja: { title: { contains: s, mode: 'insensitive' } } },
      ];
    }

    const [total, bookings] = await Promise.all([
      this.prisma.booking.count({ where }),
      this.prisma.booking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customerProfile: {
            include: { user: { select: { email: true, phoneNumber: true } } },
          },
          panditProfile: {
            include: { user: { select: { email: true, phoneNumber: true } } },
          },
          puja: true,
          pujaKit: true,
          recommendationLog: {
            include: { rule: { select: { id: true, title: true, planet: true, conditionType: true } } },
          },
          payments: { orderBy: { createdAt: 'desc' } },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      bookings,
    };
  }

  /**
   * Update booking status with audit trail in BookingStatusHistory
   */
  async updateBookingStatus(id: string, status: string | BookingStatus, reason?: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) {
      throw new NotFoundException(`Booking '${id}' not found.`);
    }

    const targetStatus = (typeof status === 'string' ? status.toUpperCase() : status) as BookingStatus;
    const isCancelled = targetStatus === BookingStatus.CANCELLED || targetStatus === BookingStatus.REJECTED;

    const updatedBooking = await this.prisma.booking.update({
      where: { id },
      data: {
        status: targetStatus,
        cancellationReason: isCancelled ? (reason || 'Cancelled by Admin') : booking.cancellationReason,
      },
      include: {
        customerProfile: {
          include: { user: true },
        },
        panditProfile: true,
        puja: true,
        payments: true,
      },
    });

    // Safely record status audit history without failing the operation if the table is not migrated
    try {
      await this.prisma.bookingStatusHistory.create({
        data: {
          bookingId: id,
          fromStatus: booking.status,
          toStatus: targetStatus,
          action: isCancelled ? 'CANCEL' : 'STATUS_UPDATE',
          changedBy: 'ADMIN',
          reason: reason || null,
        },
      });
    } catch (e: any) {
      this.logger.warn(`Notice: BookingStatusHistory table not available or error recording audit: ${e?.message || e}`);
    }

    // Send real email notification to the Customer via Gmail SMTP
    try {
      const customerEmail = updatedBooking.customerProfile?.user?.email;
      if (customerEmail) {
        const customerName = `${updatedBooking.customerProfile?.firstName || 'Devotee'} ${updatedBooking.customerProfile?.lastName || ''}`.trim();
        const panditName = updatedBooking.panditProfile?.fullName || 'Assigned Vedic Pandit';
        const pujaName = updatedBooking.puja?.title || 'Vedic Puja';
        const bookingNumber = updatedBooking.bookingNumber;
        const formattedDate = updatedBooking.pujaDate
          ? new Date(updatedBooking.pujaDate).toLocaleDateString('en-IN', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })
          : undefined;

        await this.mailService.sendBookingStatusEmail(customerEmail, {
          customerName,
          bookingNumber,
          pujaName,
          status: targetStatus,
          date: formattedDate,
          panditName,
          reason,
        });
      }
    } catch (mailErr: any) {
      console.warn(`Could not dispatch status email for booking ${id}:`, mailErr?.message);
    }

    return updatedBooking;
  }

  /**
   * Reassign a Pandit to a booking with slot conflict validation and audit trail
   */
  async reassignPandit(bookingId: string, newPanditProfileId: string, reason?: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { panditProfile: true },
    });
    if (!booking) {
      throw new NotFoundException(`Booking '${bookingId}' not found.`);
    }

    if (booking.panditProfileId === newPanditProfileId) {
      throw new BadRequestException('The selected Pandit is already assigned to this booking.');
    }

    const newPandit = await this.prisma.panditProfile.findUnique({
      where: { id: newPanditProfileId },
      include: { user: true },
    });

    if (!newPandit || !newPandit.user.isActive || newPandit.user.isDeleted) {
      throw new NotFoundException('The selected Pandit does not exist or is currently inactive.');
    }

    if (newPandit.verificationStatus !== VerificationStatus.VERIFIED) {
      throw new BadRequestException('Cannot assign Pandit: selected scholar is not verified.');
    }

    // Check if newPandit already has a conflicting booking on this date and time slot
    const conflictingBooking = await this.prisma.booking.findFirst({
      where: {
        id: { not: booking.id },
        panditProfileId: newPandit.id,
        pujaDate: booking.pujaDate,
        pujaTimeSlot: booking.pujaTimeSlot,
        status: { in: [BookingStatus.CONFIRMED, BookingStatus.ACCEPTED, BookingStatus.PENDING] },
      },
    });

    if (conflictingBooking) {
      throw new BadRequestException(
        `Pt. ${newPandit.fullName} is already booked for ${booking.pujaTimeSlot} on ${booking.pujaDate.toISOString().split('T')[0]}. Please select another Pandit.`,
      );
    }

    const updatedBooking = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { panditProfileId: newPandit.id },
      include: {
        customerProfile: true,
        panditProfile: true,
        puja: true,
      },
    });

    try {
      await this.prisma.bookingStatusHistory.create({
        data: {
          bookingId,
          fromStatus: booking.status,
          toStatus: booking.status,
          action: 'REASSIGN_PANDIT',
          changedBy: 'ADMIN',
          reason: reason || 'Pandit reassigned by Admin',
          metadata: {
            previousPanditId: booking.panditProfileId,
            previousPanditName: booking.panditProfile?.fullName || 'Previous Purohit',
            newPanditId: newPandit.id,
            newPanditName: newPandit.fullName,
          },
        },
      });
    } catch (e: any) {
      this.logger.warn(`Notice: BookingStatusHistory table not available or error recording reassignment: ${e?.message || e}`);
    }

    // Notify the newly assigned Pandit (strictly targeted to newPandit.userId)
    try {
      const dateStr = updatedBooking.pujaDate
        ? new Date(updatedBooking.pujaDate).toISOString().slice(0, 10)
        : '';
      await this.prisma.notification.create({
        data: {
          userId: newPandit.userId,
          title: 'New Puja Booking Assigned',
          message: `Admin assigned ${updatedBooking.puja?.title || 'Vedic Puja'} (Booking #${updatedBooking.bookingNumber || updatedBooking.id.slice(0, 8)}) • Date: ${dateStr} • Time: ${updatedBooking.pujaTimeSlot || ''} • Location: ${updatedBooking.city || ''}`,
          type: 'BOOKING',
          link: `/pandit/dashboard?bookingId=${updatedBooking.id}`,
        },
      });

      if (booking.panditProfile?.userId && booking.panditProfile.userId !== newPandit.userId) {
        await this.prisma.notification.create({
          data: {
            userId: booking.panditProfile.userId,
            title: 'Booking Reassigned',
            message: `Booking #${updatedBooking.bookingNumber || updatedBooking.id.slice(0, 8)} (${updatedBooking.puja?.title || 'Puja'}) has been reassigned by Admin.`,
            type: 'BOOKING',
            link: `/pandit/dashboard`,
          },
        });
      }
    } catch (notifErr: any) {
      this.logger.warn(`Could not create Pandit assignment notification: ${notifErr?.message}`);
    }

    return updatedBooking;
  }

  /**
   * Get complete audit history for a booking
   */
  async getBookingAuditHistory(bookingId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      select: { id: true, bookingNumber: true },
    });
    if (!booking) {
      throw new NotFoundException(`Booking '${bookingId}' not found.`);
    }

    try {
      return await this.prisma.bookingStatusHistory.findMany({
        where: { bookingId },
        orderBy: { createdAt: 'desc' },
      });
    } catch {
      return [];
    }
  }

  /**
   * Get all payments and transaction overview with server-side pagination, search, and full financial summary
   */
  async getPayments(query: {
    status?: string;
    method?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const isAll = Number(query.limit) === -1 || Number(query.limit) === 0;
    const limit = isAll ? 1000 : Math.max(1, Number(query.limit) || 20);
    const skip = (page - 1) * limit;

    const where: Prisma.PaymentWhereInput = {};

    if (query.status && query.status.toUpperCase() !== 'ALL') {
      where.paymentStatus = query.status.toUpperCase() as any;
    }

    if (query.method && query.method.toUpperCase() !== 'ALL') {
      where.paymentMethod = query.method.toUpperCase() as any;
    }

    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) {
        where.createdAt.gte = new Date(query.startDate);
      }
      if (query.endDate) {
        const end = new Date(query.endDate);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    if (query.search) {
      const s = query.search.trim();
      where.OR = [
        { paymentNumber: { contains: s, mode: 'insensitive' } },
        { razorpayPaymentId: { contains: s, mode: 'insensitive' } },
        { razorpayOrderId: { contains: s, mode: 'insensitive' } },
        { booking: { bookingNumber: { contains: s, mode: 'insensitive' } } },
        { booking: { customerProfile: { firstName: { contains: s, mode: 'insensitive' } } } },
        { booking: { customerProfile: { lastName: { contains: s, mode: 'insensitive' } } } },
        { booking: { customerProfile: { user: { email: { contains: s, mode: 'insensitive' } } } } },
        { booking: { customerProfile: { user: { phoneNumber: { contains: s, mode: 'insensitive' } } } } },
        { order: { orderNumber: { contains: s, mode: 'insensitive' } } },
        { order: { customerProfile: { firstName: { contains: s, mode: 'insensitive' } } } },
        { order: { customerProfile: { lastName: { contains: s, mode: 'insensitive' } } } },
        { order: { customerProfile: { user: { email: { contains: s, mode: 'insensitive' } } } } },
        { order: { customerProfile: { user: { phoneNumber: { contains: s, mode: 'insensitive' } } } } },
      ];
    }

    const [total, payments, allPaymentsSummary] = await Promise.all([
      this.prisma.payment.count({ where }),
      this.prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          booking: {
            include: {
              customerProfile: {
                include: {
                  user: {
                    select: {
                      id: true,
                      email: true,
                      phoneNumber: true,
                    },
                  },
                },
              },
              panditProfile: {
                select: {
                  id: true,
                  fullName: true,
                },
              },
              puja: {
                select: {
                  id: true,
                  title: true,
                  imageUrl: true,
                },
              },
            },
          },
          order: {
            include: {
              customerProfile: {
                include: {
                  user: {
                    select: {
                      id: true,
                      email: true,
                      phoneNumber: true,
                    },
                  },
                },
              },
              orderItems: {
                include: {
                  product: {
                    select: {
                      id: true,
                      name: true,
                      images: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
      // Authoritative financial totals across the entire database
      this.prisma.payment.groupBy({
        by: ['paymentStatus', 'paymentMethod'],
        _count: { id: true },
        _sum: { amount: true },
      }),
    ]);

    let totalPaidRevenue = 0;
    let totalPendingAmount = 0;
    let totalRefundedAmount = 0;
    let totalFailedAmount = 0;
    let successCount = 0;
    let pendingCount = 0;
    let failedCount = 0;
    let refundedCount = 0;
    let razorpayCount = 0;
    let cashCount = 0;

    for (const group of allPaymentsSummary) {
      const count = group._count.id;
      const sum = Number(group._sum.amount || 0);

      if (group.paymentStatus === 'SUCCESS') {
        totalPaidRevenue += sum;
        successCount += count;
      } else if (group.paymentStatus === 'PENDING') {
        totalPendingAmount += sum;
        pendingCount += count;
      } else if (group.paymentStatus === 'REFUNDED') {
        totalRefundedAmount += sum;
        refundedCount += count;
      } else if (group.paymentStatus === 'FAILED') {
        totalFailedAmount += sum;
        failedCount += count;
      }

      if (group.paymentMethod === 'RAZORPAY') {
        razorpayCount += count;
      } else if (group.paymentMethod === 'CASH') {
        cashCount += count;
      }
    }

    const totalRecordsInDb = successCount + pendingCount + failedCount + refundedCount;

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      summary: {
        totalRecordsInDb,
        totalPaidRevenue,
        totalPendingAmount,
        totalRefundedAmount,
        totalFailedAmount,
        successCount,
        pendingCount,
        failedCount,
        refundedCount,
        razorpayCount,
        cashCount,
      },
      payments,
    };
  }

  /**
   * Get all Pujas with category relations
   */
  async getPujas(query?: { search?: string; page?: number; limit?: number }) {
    const page = Number(query?.page) || 1;
    const limit = Number(query?.limit) || 50;
    const skip = (page - 1) * limit;

    const where: Prisma.PujaWhereInput = {};
    if (query?.search) {
      where.OR = [
        { title: { contains: query.search.trim(), mode: 'insensitive' } },
        { description: { contains: query.search.trim(), mode: 'insensitive' } },
      ];
    }

    const [total, pujas] = await Promise.all([
      this.prisma.puja.count({ where }),
      this.prisma.puja.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          category: true,
          kits: { orderBy: { sortOrder: 'asc' } },
        },
      }),
    ]);

    return { total, pujas };
  }

  /**
   * Create a new Puja
   */
  async createPuja(data: any) {
    let categoryId = data.categoryId;
    if (!categoryId) {
      let firstCat = await this.prisma.pujaCategory.findFirst();
      if (!firstCat) {
        const catName = data.categoryName || 'Vedic Rituals';
        const catSlug = (data.categorySlug || catName)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'vedic-rituals';

        firstCat = await this.prisma.pujaCategory.create({
          data: {
            name: catName,
            slug: `${catSlug}-${Date.now().toString().slice(-4)}`,
            description: 'Authentic Shastric rituals & ceremonies',
          },
        });
      }
      categoryId = firstCat.id;
    }

    const baseSlug = (data.slug || data.title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'sacred-puja';
    const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    return this.prisma.puja.create({
      data: {
        title: data.title,
        slug,
        categoryId,
        description: data.description || '',
        basePrice: data.basePrice || 3501,
        samagriPrice: data.samagriPrice || 1100,
        durationMinutes: data.durationMinutes || 120,
        requiredPandits: data.requiredPandits || 1,
        languages: data.languages || ['Hindi', 'Sanskrit', 'Marathi'],
        requiredSamagri: data.requiredSamagri || [],
        imageUrl: data.imageUrl || '/images/pujas/satyanarayan.jpg',
        isActive: data.isActive !== undefined ? data.isActive : true,
      },
      include: {
        category: true,
      },
    });
  }

  /**
   * Safe Seeder: Ensure default authentic Puja catalog, categories, and sample bookings exist
   */
  async ensureDefaultCatalogAndBookings() {
    try {
      // 1. Official Categories
      let catHome = await this.prisma.pujaCategory.findFirst({ where: { slug: 'home-pooja' } });
      if (!catHome) {
        catHome = await this.prisma.pujaCategory.create({
          data: {
            name: 'Home Pooja',
            slug: 'home-pooja',
            description: 'Auspicious home ceremonies, Griha Pravesh, Vastu Shanti, and family blessings',
          },
        });
      }

      let catDosha = await this.prisma.pujaCategory.findFirst({ where: { slug: 'dosha-nivaran' } });
      if (!catDosha) {
        catDosha = await this.prisma.pujaCategory.create({
          data: {
            name: 'Dosha Nivaran',
            slug: 'dosha-nivaran',
            description: 'Planetary pacification, Kaal Sarp, Pitra Dosh, and Vedic astrological remedies',
          },
        });
      }

      let catSanskar = await this.prisma.pujaCategory.findFirst({ where: { slug: 'vivah-sanskar' } });
      if (!catSanskar) {
        catSanskar = await this.prisma.pujaCategory.create({
          data: {
            name: 'Vivah & Sanskar',
            slug: 'vivah-sanskar',
            description: 'Vedic Vivah, Naamkaran, Upanayan, and sacred Shodasha Sanskar milestones',
          },
        });
      }

      let catHavan = await this.prisma.pujaCategory.findFirst({ where: { slug: 'havan-special-pooja' } });
      if (!catHavan) {
        catHavan = await this.prisma.pujaCategory.create({
          data: {
            name: 'Havan & Special Pooja',
            slug: 'havan-special-pooja',
            description: 'Maha Rudrabhishek, Chandi Path, Akhand Ramayan, and divine Vedic Havans',
          },
        });
      }

      let catFestival = await this.prisma.pujaCategory.findFirst({ where: { slug: 'festival-daily-pooja' } });
      if (!catFestival) {
        catFestival = await this.prisma.pujaCategory.create({
          data: {
            name: 'Festival & Daily Pooja',
            slug: 'festival-daily-pooja',
            description: 'Diwali Lakshmi Puja, Ganesh Chaturthi, Navratri, and daily devotional rites',
          },
        });
      }

      // Legacy fallback categories
      let catGanesh = await this.prisma.pujaCategory.findFirst({ where: { slug: 'ganesh-auspicious' } }) || catHome;
      let catSatya = await this.prisma.pujaCategory.findFirst({ where: { slug: 'satyanarayan-katha' } }) || catHome;
      let catGriha = await this.prisma.pujaCategory.findFirst({ where: { slug: 'griha-pravesh-vastu' } }) || catHome;
      let catShiva = await this.prisma.pujaCategory.findFirst({ where: { slug: 'shiva-rudrabhishek' } }) || catHavan;

      // 2. Comprehensive Authentic Puja Services Catalogue
      const defaultPujas = [
        // --- HOME POOJA ---
        {
          title: 'Griha Pravesh Puja',
          slug: 'griha-pravesh-puja',
          categoryId: catHome.id,
          description: 'Complete new home entering ceremony including Vastu Shanti, Navgraha Hawan, Kalash Sthapana, and kitchen boiling milk ritual.',
          basePrice: 5100,
          samagriPrice: 1899,
          durationMinutes: 180,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/griha-pravesh.jpg',
        },
        {
          title: 'Satyanarayan Katha',
          slug: 'satyanarayan-katha',
          categoryId: catHome.id,
          description: 'Auspicious Vishnu Katha and Mahapuja performed with complete Vidhi, Panchamrit, and Prasad for family peace and prosperity.',
          basePrice: 2500,
          samagriPrice: 1100,
          durationMinutes: 120,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/satyanarayan.jpg',
        },
        {
          title: 'Vastu Shanti Puja',
          slug: 'vastu-shanti-puja',
          categoryId: catHome.id,
          description: 'Sacred ritual to balance nature elements (Panchamahabhuta) and dispel negative architectural doshas from the dwelling.',
          basePrice: 7100,
          samagriPrice: 1500,
          durationMinutes: 150,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/vastu-shanti.jpg',
        },
        {
          title: 'Ganesh Puja',
          slug: 'ganesh-puja',
          categoryId: catHome.id,
          description: 'Vighnaharta invocation with 108 Durva archana and Modak offering to remove all hurdles before starting any auspicious project.',
          basePrice: 1500,
          samagriPrice: 900,
          durationMinutes: 90,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/ganesh.jpg',
        },
        {
          title: 'Griha Shanti Puja',
          slug: 'griha-shanti-puja',
          categoryId: catHome.id,
          description: 'Home tranquility prayer to ward off evil eye (Drishti dosha) and ensure perpetual harmony and positivity among family members.',
          basePrice: 3100,
          samagriPrice: 1200,
          durationMinutes: 120,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/griha-shanti.jpg',
        },
        {
          title: 'Navgraha Shanti',
          slug: 'navgraha-shanti-puja',
          categoryId: catHome.id,
          description: 'Harmonization of the nine celestial planetary deities with authentic Samidha havan to mitigate planetary malefic periods.',
          basePrice: 5100,
          samagriPrice: 1200,
          durationMinutes: 120,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/navgraha.jpg',
        },
        {
          title: 'Lakshmi Puja',
          slug: 'lakshmi-puja',
          categoryId: catHome.id,
          description: 'Ashta Lakshmi invocation with Lotus seed offerings, Sri Sukta chantings, and Kuber archana for sustained wealth and auspiciousness.',
          basePrice: 2500,
          samagriPrice: 1100,
          durationMinutes: 90,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/lakshmi.jpg',
        },
        {
          title: 'Maha Lakshmi Puja',
          slug: 'maha-lakshmi-puja',
          categoryId: catHome.id,
          description: 'Elaborate royal Lakshmi ritual with 1008 Sri Sukta Samputit havan, Kanakadhara Stotra, and Mahabhog offering for supreme prosperity.',
          basePrice: 5100,
          samagriPrice: 1800,
          durationMinutes: 150,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/maha-lakshmi.jpg',
        },
        {
          title: 'Office Opening Puja',
          slug: 'office-opening-puja',
          categoryId: catHome.id,
          description: 'Auspicious corporate sanctification with Ganesha invocation, Navgraha blessings, and Vyapar Vridhi Yantra sthapana for flourishing business.',
          basePrice: 2500,
          samagriPrice: 1500,
          durationMinutes: 120,
          languages: ['Hindi', 'English', 'Marathi'],
          imageUrl: '/images/pujas/office-opening.jpg',
        },
        {
          title: 'Shop Opening Puja',
          slug: 'shop-opening-puja',
          categoryId: catHome.id,
          description: 'Sacred commercial venture launch ceremony to bless the threshold, cash drawer (Galla), and invite footfall and commercial success.',
          basePrice: 2100,
          samagriPrice: 1200,
          durationMinutes: 120,
          languages: ['Hindi', 'Marathi'],
          imageUrl: '/images/pujas/shop-opening.jpg',
        },
        {
          title: 'Bhoomi Pujan',
          slug: 'bhoomi-pujan',
          categoryId: catHome.id,
          description: 'Foundational earth-blessing ceremony seeking permission and protection from Mother Earth, Sheshnag, and Dikpalas before construction.',
          basePrice: 5100,
          samagriPrice: 2100,
          durationMinutes: 180,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/bhoomi-pujan.jpg',
        },
        {
          title: 'Rudrabhishek',
          slug: 'rudrabhishek-home',
          categoryId: catHome.id,
          description: 'Sacred Shiva Abhishek with Panchamrit, Belpatra, and authentic Vedic Namakam-Chamakam chantings at home altar.',
          basePrice: 3100,
          samagriPrice: 1100,
          durationMinutes: 120,
          languages: ['Hindi', 'Sanskrit', 'Marathi'],
          imageUrl: '/images/pujas/rudrabhishek.jpg',
        },

        // --- DOSHA NIVARAN ---
        {
          title: 'Kaal Sarp Dosh Puja',
          slug: 'kaal-sarp-dosh-puja',
          categoryId: catDosha.id,
          description: 'Specialized Vedic rite with silver Naag-Nagin pair offering, Rahu-Ketu Japa, and Rudra Abhishek to mitigate sudden career and health reversals.',
          basePrice: 7100,
          samagriPrice: 2500,
          durationMinutes: 240,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/kaal-sarp.jpg',
        },
        {
          title: 'Mangal Dosh Puja',
          slug: 'mangal-dosh-puja',
          categoryId: catDosha.id,
          description: 'Kumbh Vivah or Mangal Graha Shanti with red coral archana and Mangal Gayatri to balance fiery marital incompatibility and delay.',
          basePrice: 5100,
          samagriPrice: 1500,
          durationMinutes: 150,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/mangal-dosh.jpg',
        },
        {
          title: 'Pitra Dosh Nivaran',
          slug: 'pitra-dosh-nivaran',
          categoryId: catDosha.id,
          description: 'Ancestral pacification ritual with Tarpana, Pinda daan, and Vishnu archana to receive blessings of departed elders and clear family karmic debt.',
          basePrice: 5100,
          samagriPrice: 2100,
          durationMinutes: 180,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/pitra-dosh.jpg',
        },
        {
          title: 'Rahu Ketu Shanti',
          slug: 'rahu-ketu-shanti',
          categoryId: catDosha.id,
          description: 'Pacification of lunar nodes Rahu and Ketu to eradicate phobias, health confusions, toxic relationships, and financial turbulence.',
          basePrice: 5100,
          samagriPrice: 1800,
          durationMinutes: 150,
          languages: ['Hindi', 'Sanskrit', 'Marathi'],
          imageUrl: '/images/pujas/rahu-ketu.jpg',
        },
        {
          title: 'Shani Shanti Puja',
          slug: 'shani-shanti-puja',
          categoryId: catDosha.id,
          description: 'Lord Shani dev archana with black sesame, mustard oil lamp, Shani Chalisa, and Dasharatha Shani Stotra to ease Sade Sati hardships.',
          basePrice: 7100,
          samagriPrice: 1400,
          durationMinutes: 120,
          languages: ['Hindi', 'Marathi'],
          imageUrl: '/images/pujas/shani-shanti.jpg',
        },
        {
          title: 'Gand Mool Shanti',
          slug: 'gand-mool-shanti',
          categoryId: catDosha.id,
          description: 'Vedic pacification performed for infants born in Mool, Ashlesha, Magha, Jyeshtha, Revati, or Ashwini nakshatras using 27 well waters and herbs.',
          basePrice: 7100,
          samagriPrice: 1800,
          durationMinutes: 180,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/gand-mool.jpg',
        },
        {
          title: 'Nakshatra Shanti',
          slug: 'nakshatra-shanti',
          categoryId: catDosha.id,
          description: 'Individual birth star deity propitiation with sacred tree leaves, specific mantras, and havan to strengthen core vitality and intellect.',
          basePrice: 5100,
          samagriPrice: 1500,
          durationMinutes: 150,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/nakshatra.jpg',
        },
        {
          title: 'Maha Mrityunjaya Jaap',
          slug: 'maha-mrityunjaya-jaap',
          categoryId: catDosha.id,
          description: '10,000+ sacred Tryambakam mantra recitations by Vedic scholars followed by Amrit havan for miraculous health recovery and overcoming critical illness.',
          basePrice: 11000,
          samagriPrice: 2800,
          durationMinutes: 240,
          languages: ['Sanskrit', 'Hindi'],
          imageUrl: '/images/pujas/mrityunjaya.jpg',
        },
        {
          title: 'Tripindi Shraddha',
          slug: 'tripindi-shraddha',
          categoryId: catDosha.id,
          description: 'Ceremony performed to appease ancestors of past 3 generations who departed unnaturally, removing obstacles in progeny and career.',
          basePrice: 7100,
          samagriPrice: 2200,
          durationMinutes: 180,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/tripindi.jpg',
        },
        {
          title: 'Narayan Nagbali Puja',
          slug: 'narayan-nagbali-puja',
          categoryId: catDosha.id,
          description: 'Sacred shastric karma for dissolving severe Pitra curses, unnatural death karma, and conferring healthy progeny to couples.',
          basePrice: 11000,
          samagriPrice: 3500,
          durationMinutes: 300,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/narayan-nagbali.jpg',
        },

        // --- VIVAH & SANSKAR ---
        {
          title: 'Vedic Vivah Sanskar',
          slug: 'vedic-vivah-sanskar',
          categoryId: catSanskar.id,
          description: 'Traditional Sanatan wedding ceremony with Kanyadaan, Saptapadi (Seven Vows around Holy Fire), Sindoor Daan, and Mangalashtaka.',
          basePrice: 11000,
          samagriPrice: 4500,
          durationMinutes: 360,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/vivah.jpg',
        },
        {
          title: 'Engagement Puja',
          slug: 'engagement-puja',
          categoryId: catSanskar.id,
          description: 'Auspicious ring exchange ceremony with Ganpati invocation, Kuldevi prayer, and alliance blessing by Gurukul Acharyas.',
          basePrice: 2500,
          samagriPrice: 1500,
          durationMinutes: 120,
          languages: ['Hindi', 'Marathi'],
          imageUrl: '/images/pujas/engagement.jpg',
        },
        {
          title: 'Sakharpuda Puja',
          slug: 'sakharpuda-puja',
          categoryId: catSanskar.id,
          description: 'Traditional Maharashtrian formal agreement and betrothal with sugar packet exchange, Oti Bharne, and family blessings.',
          basePrice: 2500,
          samagriPrice: 1400,
          durationMinutes: 120,
          languages: ['Marathi', 'Sanskrit'],
          imageUrl: '/images/pujas/sakharpuda.jpg',
        },
        {
          title: 'Naamkaran Sanskar',
          slug: 'naamkaran-sanskar',
          categoryId: catSanskar.id,
          description: 'Newborn Vedic naming ceremony honoring the child\'s Janma Rashi, Nakshatra deity, whispering the sacred name into child\'s ear.',
          basePrice: 2100,
          samagriPrice: 1100,
          durationMinutes: 90,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/naamkaran.jpg',
        },
        {
          title: 'Annaprashan Sanskar',
          slug: 'annaprashan-sanskar',
          categoryId: catSanskar.id,
          description: 'First solid food feeding rite for infant with sacred silver spoon, sweet rice kheer, and longevity blessings from elders.',
          basePrice: 2100,
          samagriPrice: 900,
          durationMinutes: 90,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/annaprashan.jpg',
        },
        {
          title: 'Mundan Sanskar',
          slug: 'mundan-sanskar',
          categoryId: catSanskar.id,
          description: 'Tonsure ceremony of child purifying previous lifetime traits, followed by Chandan lepan and Vedic Ayushya havan.',
          basePrice: 2500,
          samagriPrice: 1100,
          durationMinutes: 90,
          languages: ['Hindi', 'Marathi'],
          imageUrl: '/images/pujas/mundan.jpg',
        },
        {
          title: 'Baby Shower / Dohale Jevan Puja',
          slug: 'baby-shower-dohale-jevan-puja',
          categoryId: catSanskar.id,
          description: 'Sacred pre-natal ceremony celebrating expectant mother, blessing the unborn child with intellect and longevity, including traditional Oti.',
          basePrice: 2500,
          samagriPrice: 1300,
          durationMinutes: 120,
          languages: ['Marathi', 'Hindi'],
          imageUrl: '/images/pujas/baby-shower.jpg',
        },
        {
          title: 'Upanayan / Munj Sanskar',
          slug: 'upanayan-munj-sanskar',
          categoryId: catSanskar.id,
          description: 'Sacred thread (Janeu) initiation introducing the youth to Gayatri Mantra Diksha, Brahmacharya vow, and sacred learning.',
          basePrice: 5100,
          samagriPrice: 3500,
          durationMinutes: 300,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/upanayan.jpg',
        },
        {
          title: 'Vidyarambh Sanskar',
          slug: 'vidyarambh-sanskar',
          categoryId: catSanskar.id,
          description: 'Mother Saraswati initiation where child traces their first syllable "OM" in raw rice, invoking wisdom, speech, and intellect.',
          basePrice: 2100,
          samagriPrice: 800,
          durationMinutes: 75,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/vidyarambh.jpg',
        },
        {
          title: 'Birthday Puja',
          slug: 'birthday-puja',
          categoryId: catSanskar.id,
          description: 'Vedic Janma Dina ceremony with Ayushya Sukta havan, Markandeya prayer, and elders\' aashirwad for long, healthy life.',
          basePrice: 1500,
          samagriPrice: 800,
          durationMinutes: 60,
          languages: ['Marathi', 'Hindi'],
          imageUrl: '/images/pujas/birthday.jpg',
        },

        // --- HAVAN & SPECIAL POOJA ---
        {
          title: 'Purifying Havan',
          slug: 'purifying-havan',
          categoryId: catHavan.id,
          description: 'Sacred Agnihotra fire purification ceremony cleansing home atmosphere with herbs, guggul, and pure cow ghee.',
          basePrice: 2500,
          samagriPrice: 1400,
          durationMinutes: 120,
          languages: ['Hindi', 'Sanskrit', 'Marathi'],
          imageUrl: '/images/pujas/purifying-havan.jpg',
        },
        {
          title: 'Navgraha Havan',
          slug: 'navgraha-havan',
          categoryId: catHavan.id,
          description: 'Powerful planetary fire ritual offering ahutis for all 9 celestial deities with specialized wood (Samidha) and Vedic chants.',
          basePrice: 5100,
          samagriPrice: 1600,
          durationMinutes: 150,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/navgraha-havan.jpg',
        },
        {
          title: 'Maha Rudrabhishek',
          slug: 'maha-rudrabhishek',
          categoryId: catHavan.id,
          description: 'High-energy eleven-recitation Rudra abhishek with Sugandhit Dravyas, silver Shivalinga, and grand Mahamangalarati.',
          basePrice: 5100,
          samagriPrice: 2500,
          durationMinutes: 240,
          languages: ['Sanskrit', 'Hindi', 'Marathi'],
          imageUrl: '/images/pujas/maha-rudrabhishek.jpg',
        },
        {
          title: 'Laghu Rudra',
          slug: 'laghu-rudra',
          categoryId: catHavan.id,
          description: 'Elaborate Vedic celebration of 121 Rudra pathas chanted by multiple qualified priests to dispel fatal diseases and conquer fear.',
          basePrice: 7100,
          samagriPrice: 3100,
          durationMinutes: 300,
          languages: ['Sanskrit', 'Marathi'],
          imageUrl: '/images/pujas/laghu-rudra.jpg',
        },
        {
          title: 'Navchandi Puja',
          slug: 'navchandi-puja',
          categoryId: catHavan.id,
          description: 'Magnificent Durga Saptashati Navchandi Yagya with 700 verses chanted and consecrated havan to vanquish enemies and attain triumph.',
          basePrice: 11000,
          samagriPrice: 4000,
          durationMinutes: 360,
          languages: ['Sanskrit', 'Hindi', 'Marathi'],
          imageUrl: '/images/pujas/navchandi.jpg',
        },
        {
          title: 'Durga Saptashati Path',
          slug: 'durga-saptashati-path',
          categoryId: catHavan.id,
          description: 'Complete 13 chapters recitation from Markandeya Purana celebrating Goddess Durga\'s victory over demonic energies.',
          basePrice: 5100,
          samagriPrice: 1800,
          durationMinutes: 240,
          languages: ['Sanskrit', 'Hindi'],
          imageUrl: '/images/pujas/saptashati.jpg',
        },
        {
          title: 'Sundarkand Path',
          slug: 'sundarkand-path',
          categoryId: catHavan.id,
          description: 'Soulful recitation of Sri Ramcharitmanas Sundarkand celebrating Lord Hanuman\'s leap, removing sorrow, and instilling supreme confidence.',
          basePrice: 3100,
          samagriPrice: 1100,
          durationMinutes: 150,
          languages: ['Hindi', 'Awadhi', 'Marathi'],
          imageUrl: '/images/pujas/sundarkand.jpg',
        },
        {
          title: 'Akhand Ramayan Path',
          slug: 'akhand-ramayan-path',
          categoryId: catHavan.id,
          description: '24-hour continuous recitation of Goswami Tulsidas Ramcharitmanas by rotating Vedic scholars blessing home with divine sanctity.',
          basePrice: 11000,
          samagriPrice: 4500,
          durationMinutes: 1440,
          languages: ['Hindi', 'Awadhi'],
          imageUrl: '/images/pujas/ramayan.jpg',
        },
        {
          title: 'Hanuman Puja',
          slug: 'hanuman-puja',
          categoryId: catHavan.id,
          description: 'Sankatmochan Hanuman archana with Sindoor, Jasmine oil, 108 Hanuman Chalisa chanting, and Boondi prasad for courage and protection.',
          basePrice: 2100,
          samagriPrice: 900,
          durationMinutes: 90,
          languages: ['Hindi', 'Marathi'],
          imageUrl: '/images/pujas/hanuman.jpg',
        },
        {
          title: 'Satyanarayan Havan',
          slug: 'satyanarayan-havan',
          categoryId: catHavan.id,
          description: 'Complete Satyanarayan Katha followed immediately by Vishnu Sahasranama havan for double divine grace and fulfill vows.',
          basePrice: 3100,
          samagriPrice: 1500,
          durationMinutes: 150,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/satyanarayan-havan.jpg',
        },

        // --- FESTIVAL & DAILY POOJA ---
        {
          title: 'Diwali Lakshmi Puja',
          slug: 'diwali-lakshmi-puja',
          categoryId: catFestival.id,
          description: 'Amavasya evening sacred Lakshmi-Ganesh-Kuber Puja with silver coin abhishek, deepdan, and business ledger book blessing.',
          basePrice: 2500,
          samagriPrice: 1200,
          durationMinutes: 120,
          languages: ['Marathi', 'Hindi', 'Gujarati'],
          imageUrl: '/images/pujas/diwali-lakshmi.jpg',
        },
        {
          title: 'Ganesh Chaturthi Puja',
          slug: 'ganesh-chaturthi-puja',
          categoryId: catFestival.id,
          description: 'Bhadrapada Shukla Chaturthi Pranpratishtha of Lord Ganesha idol at home with 21 Modaks, Shodashopachara Vidhi, and Aarti.',
          basePrice: 2100,
          samagriPrice: 1100,
          durationMinutes: 90,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/ganesh-chaturthi.jpg',
        },
        {
          title: 'Navratri Puja',
          slug: 'navratri-puja',
          categoryId: catFestival.id,
          description: 'Ghatasthapana (Kalash installation), Akhand Jyot lighting, and daily nine forms of Durga invocations culminating in Kanya Pujan.',
          basePrice: 3100,
          samagriPrice: 1500,
          durationMinutes: 150,
          languages: ['Hindi', 'Marathi', 'Gujarati'],
          imageUrl: '/images/pujas/navratri.jpg',
        },
        {
          title: 'Mangalagaur Puja',
          slug: 'mangalagaur-puja',
          categoryId: catFestival.id,
          description: 'Shravan traditional ceremony for newly married brides worshipping Goddess Annapurna and Shiva with 16 types of leaves and songs.',
          basePrice: 2500,
          samagriPrice: 1400,
          durationMinutes: 150,
          languages: ['Marathi'],
          imageUrl: '/images/pujas/mangalagaur.jpg',
        },
        {
          title: 'Tulsi Vivah Puja',
          slug: 'tulsi-vivah-puja',
          categoryId: catFestival.id,
          description: 'Kartik Shukla Ekadashi ceremonial wedding of sacred Tulsi plant with Lord Shaligram marking commencement of Hindu marriage season.',
          basePrice: 2100,
          samagriPrice: 1200,
          durationMinutes: 120,
          languages: ['Marathi', 'Hindi'],
          imageUrl: '/images/pujas/tulsi-vivah.jpg',
        },
        {
          title: 'Dhanteras Puja',
          slug: 'dhanteras-puja',
          categoryId: catFestival.id,
          description: 'Lord Dhanvantari and Kuber prayer with new utensil/gold purification, Yama Deepam at house entrance for disease prevention.',
          basePrice: 1500,
          samagriPrice: 900,
          durationMinutes: 90,
          languages: ['Hindi', 'Marathi'],
          imageUrl: '/images/pujas/dhanteras.jpg',
        },
        {
          title: 'Shravan Shiv Puja',
          slug: 'shravan-shiv-puja',
          categoryId: catFestival.id,
          description: 'Holy Shravan Somwar special Bilvarchana with Panchamrit abhishek, Bhasma offering, and Shiva Mahimna Stotra recitation.',
          basePrice: 2100,
          samagriPrice: 900,
          durationMinutes: 90,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          imageUrl: '/images/pujas/shravan-shiv.jpg',
        },
        {
          title: 'Vehicle Puja',
          slug: 'vehicle-puja',
          categoryId: catFestival.id,
          description: 'Vahan Puja for new car, bike, or commercial truck with coconut breaking, lime-chilli raksha, Swastika chandan marking, and safety mantra.',
          basePrice: 1100,
          samagriPrice: 500,
          durationMinutes: 45,
          languages: ['Hindi', 'Marathi', 'English'],
          imageUrl: '/images/pujas/vehicle.jpg',
        },
        {
          title: 'Daily Griha Puja',
          slug: 'daily-griha-puja',
          categoryId: catFestival.id,
          description: 'Daily sacred home shrine ritual including deity bath, fresh flowers, incense, dhoop, light offering, and morning family shloka prayer.',
          basePrice: 1100,
          samagriPrice: 400,
          durationMinutes: 45,
          languages: ['Marathi', 'Hindi'],
          imageUrl: '/images/pujas/daily-griha.jpg',
        },
      ];

      for (const p of defaultPujas) {
        const existing = await this.prisma.puja.findFirst({ where: { slug: p.slug } });
        if (!existing) {
          await this.prisma.puja.create({
            data: {
              title: p.title,
              slug: p.slug,
              categoryId: p.categoryId,
              description: p.description,
              basePrice: p.basePrice,
              samagriPrice: p.samagriPrice,
              durationMinutes: p.durationMinutes,
              requiredPandits: 1,
              languages: p.languages,
              requiredSamagri: [],
              imageUrl: p.imageUrl,
              isActive: true,
            },
          });
        } else {
          await this.prisma.puja.update({
            where: { id: existing.id },
            data: {
              basePrice: p.basePrice,
              durationMinutes: p.durationMinutes,
            },
          });
        }
      }

      // 3. Ensure Verified Gurukul Pandits Exist
      const defaultPandits = [
        {
          fullName: 'Pt. Devendra Shastri',
          email: 'devendra.shastri@devsutra.in',
          phone: '+919822011001',
          experienceYears: 18,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          specializations: ['Griha Pravesh', 'Vastu Shanti', 'Navgraha Hawan', 'Satyanarayan Katha'],
          city: 'Pune',
          state: 'Maharashtra',
          serviceAreas: ['Kothrud', 'Aundh', 'Baner', 'Shivaji Nagar', 'Viman Nagar', 'Hadapsar'],
          bio: 'Acharya from Sampurnanand Sanskrit Vishwavidyalaya, Varanasi. 18+ years of expertise in Rigvedic Karmakanda, Vastu Shanti, and auspicious new house consecration.',
          basePrice: 2500,
          averageRating: 4.95,
          totalReviews: 64,
        },
        {
          fullName: 'Pt. Vidyadhar Joshi',
          email: 'vidyadhar.joshi@devsutra.in',
          phone: '+919822011002',
          experienceYears: 15,
          languages: ['Marathi', 'Sanskrit', 'Hindi'],
          specializations: ['Maha Rudrabhishek', 'Laghu Rudra', 'Kaal Sarp Dosh', 'Pitra Dosh Nivaran'],
          city: 'Pune',
          state: 'Maharashtra',
          serviceAreas: ['Kothrud', 'Deccan', 'Swargate', 'Sinhagad Road', 'Pimpri-Chinchwad'],
          bio: 'Vedashastrasampanna from Trimbakeshwar Gurukul. Specialized in Shiva Rudrabhishek, ancestral pacification, and complex dosha nivaran pujas with pure Shastric vidhi.',
          basePrice: 2100,
          averageRating: 4.9,
          totalReviews: 48,
        },
        {
          fullName: 'Pt. Balkrishna Dixit',
          email: 'balkrishna.dixit@devsutra.in',
          phone: '+919822011003',
          experienceYears: 22,
          languages: ['Marathi', 'Hindi', 'Gujarati', 'Sanskrit'],
          specializations: ['Vedic Vivah Sanskar', 'Sakharpuda', 'Upanayan Sanskar', 'Naamkaran'],
          city: 'Mumbai',
          state: 'Maharashtra',
          serviceAreas: ['Dadar', 'Borivali', 'Andheri', 'Thane', 'Navi Mumbai', 'Pune'],
          bio: 'Gold Medalist in Shukla Yajurveda from Pune Ved Pathashala. 22+ years officiating sacred weddings, Saptapadi, and Shodasha Sanskar lifecycle rituals.',
          basePrice: 3100,
          averageRating: 4.98,
          totalReviews: 92,
        },
        {
          fullName: 'Pt. Shrikant Guruji',
          email: 'shrikant.guruji@devsutra.in',
          phone: '+919822011004',
          experienceYears: 12,
          languages: ['Marathi', 'Hindi', 'Sanskrit'],
          specializations: ['Navchandi Puja', 'Durga Saptashati', 'Purifying Havan', 'Ganesh Puja'],
          city: 'Nashik',
          state: 'Maharashtra',
          serviceAreas: ['Panchavati', 'College Road', 'Indira Nagar', 'Trimbak Road', 'Pune'],
          bio: 'Trained under senior Acharyas at Alandi Ved Vidyalaya. Renowned for soulful Durga Saptashati path, Agnihotra purifying havans, and Vighnaharta Ganesh pujas.',
          basePrice: 2100,
          averageRating: 4.85,
          totalReviews: 36,
        },
      ];

      for (const dp of defaultPandits) {
        let user = await this.prisma.user.findFirst({ where: { email: dp.email } });
        if (!user) {
          user = await this.prisma.user.create({
            data: {
              email: dp.email,
              phoneNumber: dp.phone,
              passwordHash: '$2b$10$wTz6r7xHqKkKkKkKkKkKe.wTz6r7xHqKkKkKkKkKkK',
              role: 'PANDIT',
              isActive: true,
            },
          });
        }
        let profile = await this.prisma.panditProfile.findFirst({ where: { userId: user.id } });
        if (!profile) {
          await this.prisma.panditProfile.create({
            data: {
              userId: user.id,
              fullName: dp.fullName,
              experienceYears: dp.experienceYears,
              languages: dp.languages,
              specializations: dp.specializations,
              city: dp.city,
              state: dp.state,
              serviceAreas: dp.serviceAreas,
              bio: dp.bio,
              basePrice: dp.basePrice,
              averageRating: dp.averageRating,
              totalReviews: dp.totalReviews,
              verificationStatus: 'VERIFIED',
              isAvailable: true,
            },
          });
        }
      }

      // 4. Connect Pandits to Pujas
      const allPujas = await this.prisma.puja.findMany();
      const allPandits = await this.prisma.panditProfile.findMany();
      for (const pandit of allPandits) {
        for (const puja of allPujas) {
          await this.prisma.panditService.upsert({
            where: {
              panditProfileId_pujaId: {
                panditProfileId: pandit.id,
                pujaId: puja.id,
              },
            },
            create: {
              panditProfileId: pandit.id,
              pujaId: puja.id,
              isActive: true,
            },
            update: {
              isActive: true,
            },
          }).catch(() => {});
        }
      }

      // 4. Default Bookings & Payments if none exist
      const bookingsCount = await this.prisma.booking.count();
      if (bookingsCount === 0 && allPujas.length > 0 && allPandits.length > 0) {
        const customer = await this.prisma.customerProfile.findFirst({ where: { user: { isDeleted: false } } });
        if (customer) {
          const booking1 = await this.prisma.booking.create({
            data: {
              bookingNumber: 'DS-206181-624',
              customerProfileId: customer.id,
              panditProfileId: allPandits[0].id,
              pujaId: allPujas[0].id,
              pujaDate: new Date(Date.now() + 86400000 * 3),
              pujaTimeSlot: '09:00 AM (Shubh Choghadiya)',
              pujaLanguage: 'Marathi',
              venueAddress: 'Flat 101, Shivam Heights, Kothrud',
              city: 'Pune',
              pincode: '411038',
              includeSamagri: true,
              pujaFee: new Prisma.Decimal(3501),
              samagriFee: new Prisma.Decimal(1100),
              platformFee: new Prisma.Decimal(99),
              discountAmount: new Prisma.Decimal(0),
              totalAmount: new Prisma.Decimal(4700),
              status: 'CONFIRMED',
            },
          });

          await this.prisma.payment.create({
            data: {
              paymentNumber: `PAY-${Date.now()}`,
              bookingId: booking1.id,
              amount: new Prisma.Decimal(4700),
              paymentMethod: 'RAZORPAY',
              paymentStatus: 'SUCCESS',
              razorpayPaymentId: `pay_sample_${Date.now()}`,
            },
          });
        }
      }
    } catch (e) {
      console.warn('ensureDefaultCatalogAndBookings warning:', e);
    }
  }

  /**
   * Update an existing Puja
   */
  async updatePuja(id: string, data: any) {
    const updates: any = {};
    if (data.title !== undefined) updates.title = String(data.title).trim();
    if (data.description !== undefined) updates.description = String(data.description);
    if (data.vidhi !== undefined) updates.vidhi = data.vidhi ? String(data.vidhi) : null;
    if (Array.isArray(data.benefits)) updates.benefits = data.benefits;
    if (Array.isArray(data.availableLocations)) updates.availableLocations = data.availableLocations;
    if (Array.isArray(data.requiredSamagri)) updates.requiredSamagri = data.requiredSamagri;
    if (Array.isArray(data.languages)) updates.languages = data.languages;
    if (data.basePrice !== undefined) updates.basePrice = new Prisma.Decimal(data.basePrice);
    if (data.samagriPrice !== undefined) updates.samagriPrice = new Prisma.Decimal(data.samagriPrice);
    if (data.durationMinutes !== undefined) updates.durationMinutes = Number(data.durationMinutes);
    if (data.isActive !== undefined) updates.isActive = Boolean(data.isActive);
    if (data.categoryId !== undefined) updates.categoryId = data.categoryId;

    return this.prisma.puja.update({
      where: { id },
      data: updates,
      include: { category: true, kits: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  // ==========================================
  // PUJA KITS MANAGEMENT
  // ==========================================

  async upsertPujaKit(pujaId: string, data: any) {
    const kitType = (data.kitType || 'BASIC').toUpperCase();
    const sortOrder = kitType === 'NONE' ? 0 : kitType === 'BASIC' ? 1 : 2;
    return this.prisma.pujaKit.upsert({
      where: {
        pujaId_kitType: {
          pujaId,
          kitType: kitType as any,
        },
      },
      update: {
        name: data.name,
        description: data.description ?? null,
        price: new Prisma.Decimal(data.price ?? 0),
        includedItems: data.includedItems ?? [],
        isAvailable: data.isAvailable !== undefined ? Boolean(data.isAvailable) : true,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
        sortOrder,
      },
      create: {
        pujaId,
        kitType: kitType as any,
        name: data.name,
        description: data.description ?? null,
        price: new Prisma.Decimal(data.price ?? 0),
        includedItems: data.includedItems ?? [],
        isAvailable: data.isAvailable !== undefined ? Boolean(data.isAvailable) : true,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
        sortOrder,
      },
    });
  }

  async deletePujaKit(kitId: string) {
    await this.prisma.pujaKit.delete({ where: { id: kitId } });
    return { success: true };
  }

  // ==========================================
  // PANDIT SERVICES & AVAILABILITY MANAGEMENT
  // ==========================================

  async getPanditServices(panditProfileId: string) {
    return this.prisma.panditService.findMany({
      where: { panditProfileId },
      include: { puja: { include: { category: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async upsertPanditService(panditProfileId: string, data: any) {
    return this.prisma.panditService.upsert({
      where: {
        panditProfileId_pujaId: {
          panditProfileId,
          pujaId: data.pujaId,
        },
      },
      update: {
        customPrice:
          data.customPrice !== undefined && data.customPrice !== null && data.customPrice !== ''
            ? new Prisma.Decimal(data.customPrice)
            : null,
        travelCharges:
          data.travelCharges !== undefined && data.travelCharges !== null && data.travelCharges !== ''
            ? new Prisma.Decimal(data.travelCharges)
            : null,
        additionalCharges:
          data.additionalCharges !== undefined &&
          data.additionalCharges !== null &&
          data.additionalCharges !== ''
            ? new Prisma.Decimal(data.additionalCharges)
            : null,
        isApproved: data.isApproved !== undefined ? Boolean(data.isApproved) : true,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      },
      create: {
        panditProfileId,
        pujaId: data.pujaId,
        customPrice:
          data.customPrice !== undefined && data.customPrice !== null && data.customPrice !== ''
            ? new Prisma.Decimal(data.customPrice)
            : null,
        travelCharges:
          data.travelCharges !== undefined && data.travelCharges !== null && data.travelCharges !== ''
            ? new Prisma.Decimal(data.travelCharges)
            : null,
        additionalCharges:
          data.additionalCharges !== undefined &&
          data.additionalCharges !== null &&
          data.additionalCharges !== ''
            ? new Prisma.Decimal(data.additionalCharges)
            : null,
        isApproved: data.isApproved !== undefined ? Boolean(data.isApproved) : true,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      },
      include: { puja: true },
    });
  }

  async deletePanditService(serviceId: string) {
    await this.prisma.panditService.delete({ where: { id: serviceId } });
    return { success: true };
  }

  async getPanditAvailability(panditProfileId: string) {
    const [schedule, bookings] = await Promise.all([
      this.prisma.availability.findMany({
        where: { panditProfileId },
        orderBy: [{ specificDate: 'asc' }, { startTime: 'asc' }],
      }),
      this.prisma.booking.findMany({
        where: {
          panditProfileId,
          status: { in: ['PENDING', 'ACCEPTED', 'CONFIRMED', 'IN_PROGRESS'] },
        },
        include: {
          puja: { select: { title: true } },
          customerProfile: { select: { firstName: true, lastName: true } },
        },
        orderBy: { pujaDate: 'asc' },
      }),
    ]);
    return { schedule, bookedSlots: bookings };
  }

  async upsertPanditAvailability(panditProfileId: string, data: any) {
    const specificDate = data.specificDate
      ? new Date(`${String(data.specificDate).split('T')[0]}T00:00:00.000Z`)
      : null;
    return this.prisma.availability.create({
      data: {
        panditProfileId,
        specificDate,
        dayOfWeek: data.dayOfWeek || null,
        startTime: data.startTime || '06:00',
        endTime: data.endTime || '21:00',
        isBooked: Boolean(data.isBooked),
        isRecurring: Boolean(data.isRecurring && data.dayOfWeek),
      },
    });
  }

  async deletePanditAvailability(slotId: string) {
    await this.prisma.availability.delete({ where: { id: slotId } });
    return { success: true };
  }

  // ==========================================
  // HOROSCOPE RECOMMENDATION RULES & ANALYTICS
  // ==========================================

  async getHoroscopeRules() {
    return this.prisma.horoscopeRecommendationRule.findMany({
      include: {
        puja: { select: { id: true, title: true, slug: true, basePrice: true } },
        _count: { select: { logs: true } },
      },
      orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async createHoroscopeRule(data: any) {
    return this.prisma.horoscopeRecommendationRule.create({
      data: {
        title: String(data.title || '').trim(),
        planet: String(data.planet || 'SHUKRA').toUpperCase(),
        conditionType: String(data.conditionType || 'AFFLICTED').toUpperCase(),
        conditionConfig: data.conditionConfig || {},
        pujaId: data.pujaId,
        reasonTemplate: String(data.reasonTemplate || '').trim(),
        astrologicalExplanation: String(data.astrologicalExplanation || '').trim(),
        traditionalBenefits: Array.isArray(data.traditionalBenefits)
          ? data.traditionalBenefits
          : [],
        priority: Number(data.priority) || 10,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      },
      include: { puja: { select: { id: true, title: true, slug: true, basePrice: true } } },
    });
  }

  async updateHoroscopeRule(id: string, data: any) {
    const updates: any = {};
    if (data.title !== undefined) updates.title = String(data.title).trim();
    if (data.planet !== undefined) updates.planet = String(data.planet).toUpperCase();
    if (data.conditionType !== undefined) updates.conditionType = String(data.conditionType).toUpperCase();
    if (data.conditionConfig !== undefined) updates.conditionConfig = data.conditionConfig;
    if (data.pujaId !== undefined) updates.pujaId = data.pujaId;
    if (data.reasonTemplate !== undefined) updates.reasonTemplate = String(data.reasonTemplate).trim();
    if (data.astrologicalExplanation !== undefined) updates.astrologicalExplanation = String(data.astrologicalExplanation).trim();
    if (Array.isArray(data.traditionalBenefits)) updates.traditionalBenefits = data.traditionalBenefits;
    if (data.priority !== undefined) updates.priority = Number(data.priority);
    if (data.isActive !== undefined) updates.isActive = Boolean(data.isActive);

    return this.prisma.horoscopeRecommendationRule.update({
      where: { id },
      data: updates,
      include: { puja: { select: { id: true, title: true, slug: true, basePrice: true } } },
    });
  }

  async deleteHoroscopeRule(id: string) {
    await this.prisma.horoscopeRecommendationRule.delete({ where: { id } });
    return { success: true };
  }

  async getHoroscopeAnalytics() {
    const [totalGenerated, totalSelected, totalBooked, totalCustomersWithKundali, recentLogs, groupedByPuja] =
      await Promise.all([
        this.prisma.horoscopeRecommendationLog.count(),
        this.prisma.horoscopeRecommendationLog.count({
          where: { status: { in: ['SELECTED', 'BOOKED'] } },
        }),
        this.prisma.horoscopeRecommendationLog.count({
          where: { status: 'BOOKED' },
        }),
        this.prisma.customerKundali.count({ where: { isComplete: true } }),
        this.prisma.horoscopeRecommendationLog.findMany({
          take: 25,
          orderBy: { createdAt: 'desc' },
          include: {
            customerProfile: {
              select: {
                firstName: true,
                lastName: true,
                user: { select: { email: true } },
              },
            },
            puja: { select: { title: true, basePrice: true } },
            rule: { select: { title: true, planet: true, conditionType: true } },
            booking: { select: { bookingNumber: true, totalAmount: true, status: true } },
          },
        }),
        this.prisma.horoscopeRecommendationLog.groupBy({
          by: ['pujaId', 'status'],
          _count: { id: true },
        }),
      ]);

    const conversionRate =
      totalGenerated > 0 ? Number(((totalBooked / totalGenerated) * 100).toFixed(1)) : 0;
    const selectionRate =
      totalGenerated > 0 ? Number(((totalSelected / totalGenerated) * 100).toFixed(1)) : 0;

    return {
      summary: {
        totalCustomersWithKundali,
        totalGenerated,
        totalSelected,
        totalBooked,
        selectionRate,
        conversionRate,
      },
      groupedByPuja,
      recentLogs,
    };
  }

  /**
   * Comprehensive Reports and Business Analytics
   */
  async getReports() {
    const [recentBookings, topPujas, payments] = await Promise.all([
      this.prisma.booking.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { puja: true, customerProfile: true, panditProfile: true },
      }),
      this.prisma.puja.findMany({
        take: 5,
        orderBy: { bookings: { _count: 'desc' } },
        include: { _count: { select: { bookings: true } } },
      }),
      this.prisma.payment.findMany({
        where: { paymentStatus: 'SUCCESS' },
        select: { amount: true, createdAt: true },
      }),
    ]);

    const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

    return {
      totalRevenue,
      totalPaidTransactions: payments.length,
      topPujas: topPujas.map((p) => ({
        id: p.id,
        title: p.title,
        bookingsCount: p._count.bookings,
        basePrice: p.basePrice,
      })),
      recentBookings,
    };
  }

  // ==========================================
  // CATEGORIES MANAGEMENT
  // ==========================================
  async getCategories(query?: { search?: string }) {
    const where: Prisma.PujaCategoryWhereInput = {};
    if (query?.search) {
      where.OR = [
        { name: { contains: query.search.trim(), mode: 'insensitive' } },
        { slug: { contains: query.search.trim(), mode: 'insensitive' } },
      ];
    }
    return this.prisma.pujaCategory.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { pujas: true },
        },
      },
    });
  }

  async createCategory(data: { name: string; slug?: string; description?: string; imageUrl?: string; isActive?: boolean }) {
    const slug = data.slug?.trim() || data.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    return this.prisma.pujaCategory.create({
      data: {
        name: data.name.trim(),
        slug,
        description: data.description?.trim(),
        imageUrl: data.imageUrl,
        isActive: data.isActive !== undefined ? data.isActive : true,
      },
    });
  }

  async updateCategory(id: string, data: any) {
    return this.prisma.pujaCategory.update({
      where: { id },
      data,
    });
  }

  async deleteCategory(id: string) {
    return this.prisma.pujaCategory.delete({
      where: { id },
    });
  }

  // ==========================================
  // PRODUCTS / SAMAGRI MANAGEMENT
  // ==========================================
  async getProducts(query?: {
    search?: string;
    category?: string;
    productType?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Number(query?.page) || 1;
    const limit = Number(query?.limit) || 50;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      isDeleted: false,
    };

    if (query?.productType && query.productType !== 'ALL') {
      where.productType = query.productType.trim().toUpperCase();
    }

    if (query?.category && query.category !== 'ALL') {
      where.category = query.category;
    }

    if (query?.search) {
      where.OR = [
        { name: { contains: query.search.trim(), mode: 'insensitive' } },
        { category: { contains: query.search.trim(), mode: 'insensitive' } },
        { slug: { contains: query.search.trim(), mode: 'insensitive' } },
        { planetAssociation: { contains: query.search.trim(), mode: 'insensitive' } },
      ];
    }

    const [total, products] = await Promise.all([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        include: {
          variants: { orderBy: { price: 'asc' } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: products,
    };
  }

  private sanitizeProductImages(images: any): string[] {
    if (!Array.isArray(images)) return [];
    return images.map((u) => String(u || '').trim()).filter(Boolean);
  }

  async createProduct(data: any) {
    if (!data?.name?.trim()) {
      throw new BadRequestException('Product name is required.');
    }
    const priceNum = Number(data.price || 0);
    if (priceNum <= 0) {
      throw new BadRequestException('Selling price must be greater than ₹0.');
    }
    const cleanImages = this.sanitizeProductImages(data.images);
    const isGemstone = String(data.productType || '').toUpperCase() === 'GEMSTONE';
    const awaitingImage = Boolean(data.awaitingImage) || cleanImages.length === 0;

    // Never publish a gemstone without verified price and real image
    const requestedActive = data.isActive !== undefined ? Boolean(data.isActive) : !isGemstone || !awaitingImage;
    if (isGemstone && requestedActive && awaitingImage) {
      throw new BadRequestException('Cannot publish gemstone without uploading at least one real product photograph.');
    }

    const slug =
      data.slug?.trim() ||
      data.name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '') +
        '-' +
        Date.now().toString().slice(-4);

    return this.prisma.product.create({
      data: {
        name: data.name.trim(),
        slug,
        description: data.description || '',
        category: data.category || (isGemstone ? 'Gemstones' : 'Puja Samagri'),
        productType: data.productType ? String(data.productType).toUpperCase() : null,
        subCategory: data.subCategory || null,
        planetAssociation: data.planetAssociation || null,
        gstRate: data.gstRate !== undefined ? new Prisma.Decimal(data.gstRate) : new Prisma.Decimal(0),
        shippingFee: data.shippingFee !== undefined ? new Prisma.Decimal(data.shippingFee) : new Prisma.Decimal(0),
        deliveryEstimate: data.deliveryEstimate || null,
        awaitingImage,
        metadata: data.metadata || undefined,
        price: new Prisma.Decimal(priceNum),
        discountPrice: data.discountPrice ? new Prisma.Decimal(data.discountPrice) : null,
        stockQuantity: Number(data.stockQuantity || 0),
        images: cleanImages,
        isActive: requestedActive,
        ...(Array.isArray(data.variants) && data.variants.length > 0
          ? {
              variants: {
                create: data.variants.map((v: any) => ({
                  name: String(v.name || 'Standard').trim(),
                  sku: v.sku?.trim() || null,
                  price: new Prisma.Decimal(Number(v.price || priceNum)),
                  discountPrice: v.discountPrice ? new Prisma.Decimal(v.discountPrice) : null,
                  stockQuantity: Number(v.stockQuantity || 0),
                  attributes: v.attributes || undefined,
                  isActive: v.isActive !== undefined ? Boolean(v.isActive) : true,
                })),
              },
            }
          : {}),
      },
      include: { variants: true },
    });
  }

  async updateProduct(id: string, data: any) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Product not found.');

    const updateData: any = {};
    const allowedScalar = [
      'name',
      'description',
      'category',
      'productType',
      'subCategory',
      'planetAssociation',
      'deliveryEstimate',
      'awaitingImage',
      'metadata',
      'isActive',
    ];
    for (const k of allowedScalar) {
      if (data[k] !== undefined) updateData[k] = data[k];
    }

    if (data.images !== undefined) {
      const cleanImages = this.sanitizeProductImages(data.images);
      updateData.images = cleanImages;
      if (cleanImages.length === 0) updateData.awaitingImage = true;
      else if (data.awaitingImage === undefined) updateData.awaitingImage = false;
    }

    if (data.price !== undefined) updateData.price = new Prisma.Decimal(Number(data.price));
    if (data.discountPrice !== undefined) {
      updateData.discountPrice = data.discountPrice ? new Prisma.Decimal(Number(data.discountPrice)) : null;
    }
    if (data.gstRate !== undefined) updateData.gstRate = new Prisma.Decimal(Number(data.gstRate));
    if (data.shippingFee !== undefined) updateData.shippingFee = new Prisma.Decimal(Number(data.shippingFee));
    if (data.stockQuantity !== undefined) updateData.stockQuantity = Number(data.stockQuantity);

    const nextType = String(updateData.productType ?? existing.productType ?? '').toUpperCase();
    const nextAwaiting = updateData.awaitingImage ?? existing.awaitingImage;
    const nextImages = updateData.images ?? existing.images;
    if (nextType === 'GEMSTONE' && updateData.isActive === true && (nextAwaiting || !Array.isArray(nextImages) || nextImages.length === 0)) {
      throw new BadRequestException('Cannot publish gemstone until at least one real photograph is uploaded.');
    }

    return this.prisma.product.update({
      where: { id },
      data: updateData,
      include: { variants: true },
    });
  }

  async createProductVariant(productId: string, data: any) {
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new NotFoundException('Product not found.');
    const priceNum = Number(data.price || 0);
    if (priceNum <= 0) throw new BadRequestException('Variant selling price must be greater than ₹0.');

    return this.prisma.productVariant.create({
      data: {
        productId,
        name: String(data.name || '').trim() || 'Variant',
        sku: data.sku?.trim() || null,
        price: new Prisma.Decimal(priceNum),
        discountPrice: data.discountPrice ? new Prisma.Decimal(Number(data.discountPrice)) : null,
        stockQuantity: Number(data.stockQuantity || 0),
        attributes: data.attributes || undefined,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      },
    });
  }

  async updateProductVariant(variantId: string, data: any) {
    const existing = await this.prisma.productVariant.findUnique({ where: { id: variantId } });
    if (!existing) throw new NotFoundException('Variant not found.');
    const updateData: any = {};
    if (data.name !== undefined) updateData.name = String(data.name).trim();
    if (data.sku !== undefined) updateData.sku = data.sku ? String(data.sku).trim() : null;
    if (data.price !== undefined) updateData.price = new Prisma.Decimal(Number(data.price));
    if (data.discountPrice !== undefined) {
      updateData.discountPrice = data.discountPrice ? new Prisma.Decimal(Number(data.discountPrice)) : null;
    }
    if (data.stockQuantity !== undefined) updateData.stockQuantity = Number(data.stockQuantity);
    if (data.attributes !== undefined) updateData.attributes = data.attributes;
    if (data.isActive !== undefined) updateData.isActive = Boolean(data.isActive);

    return this.prisma.productVariant.update({
      where: { id: variantId },
      data: updateData,
    });
  }

  async deleteProductVariant(variantId: string) {
    return this.prisma.productVariant.update({
      where: { id: variantId },
      data: { isActive: false },
    });
  }

  async getGemstoneAnalytics() {
    const gemstones = await this.prisma.product.findMany({
      where: {
        isDeleted: false,
        OR: [{ productType: 'GEMSTONE' }, { category: { contains: 'Gemstone', mode: 'insensitive' } }],
      },
      include: {
        variants: { where: { isActive: true } },
        orderItems: {
          include: {
            order: { select: { status: true, paymentStatus: true, totalAmount: true, createdAt: true } },
          },
        },
      },
    });

    const totalGemstones = gemstones.length;
    const publishedGemstones = gemstones.filter((g) => g.isActive && !g.awaitingImage).length;
    const lowStockGemstones = gemstones.filter((g) => g.stockQuantity > 0 && g.stockQuantity <= 3).length;
    const outOfStockGemstones = gemstones.filter((g) => g.stockQuantity <= 0).length;

    let totalOrders = 0;
    let paidRevenue = 0;
    for (const g of gemstones) {
      for (const oi of g.orderItems) {
        totalOrders++;
        if (oi.order?.paymentStatus === PaymentStatus.SUCCESS) {
          paidRevenue += Number(oi.totalPrice || 0);
        }
      }
    }

    return {
      totalGemstones,
      publishedGemstones,
      lowStockGemstones,
      outOfStockGemstones,
      totalOrders,
      paidRevenue: Math.round(paidRevenue * 100) / 100,
    };
  }

  async deleteProduct(id: string) {
    return this.prisma.product.update({
      where: { id },
      data: { isDeleted: true, deletedAt: new Date() },
    });
  }

  // ==========================================
  // ORDERS MANAGEMENT
  // ==========================================
  async getOrders(query?: { status?: string; search?: string; page?: number; limit?: number }) {
    const page = Number(query?.page) || 1;
    const limit = Number(query?.limit) || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = {};

    if (query?.status && query.status !== 'ALL') {
      where.status = query.status as OrderStatus;
    }

    if (query?.search) {
      const s = query.search.trim();
      where.OR = [
        { orderNumber: { contains: s, mode: 'insensitive' } },
        { trackingNumber: { contains: s, mode: 'insensitive' } },
        { customerProfile: { firstName: { contains: s, mode: 'insensitive' } } },
        { customerProfile: { lastName: { contains: s, mode: 'insensitive' } } },
        { customerProfile: { user: { email: { contains: s, mode: 'insensitive' } } } },
      ];
    }

    const [total, orders] = await Promise.all([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customerProfile: {
            include: {
              user: { select: { email: true, phoneNumber: true } },
            },
          },
          shippingAddress: true,
          orderItems: {
            include: { product: true },
          },
          payments: true,
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: orders,
    };
  }

  async updateOrderStatus(id: string, status: OrderStatus) {
    const updated = await this.prisma.order.update({
      where: { id },
      data: { status },
      include: {
        customerProfile: {
          include: { user: { select: { id: true, email: true, phoneNumber: true } } },
        },
      },
    });

    const userId = updated.customerProfile?.userId;
    const statusLabel = status.replace(/_/g, ' ');
    const title = `Order ${statusLabel}`;
    const message = `Your DevSutra order #${updated.orderNumber} status has been updated to ${statusLabel}.`;

    if (userId) {
      await this.prisma.notification
        .create({
          data: {
            userId,
            title,
            message,
            type: 'ORDER_UPDATE',
          },
        })
        .catch(() => {});
    }

    const phone = updated.customerProfile?.user?.phoneNumber;
    const msg91Key = process.env.MSG91_AUTH_KEY;
    if (phone && msg91Key) {
      const cleanPhone = phone.replace(/\D/g, '');
      const mobile = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
      fetch('https://control.msg91.com/api/v5/flow/', {
        method: 'POST',
        headers: { authkey: msg91Key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobiles: mobile,
          VAR1: updated.orderNumber,
          VAR2: statusLabel,
        }),
      }).catch(() => {});
    }

    return updated;
  }

  async updateOrderTracking(id: string, trackingNumber: string) {
    return this.prisma.order.update({
      where: { id },
      data: { trackingNumber: trackingNumber.trim() },
    });
  }

  // ==========================================
  // REVIEWS MANAGEMENT
  // ==========================================
  async getReviews(query?: { rating?: number; isPublished?: boolean; search?: string; page?: number; limit?: number }) {
    const page = Number(query?.page) || 1;
    const limit = Number(query?.limit) || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ReviewWhereInput = {};

    if (query?.rating) {
      where.rating = Number(query.rating);
    }
    if (query?.isPublished !== undefined) {
      where.isPublished = query.isPublished;
    }

    const [total, reviews] = await Promise.all([
      this.prisma.review.count({ where }),
      this.prisma.review.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: { id: true, email: true, phoneNumber: true, customerProfile: true },
          },
          panditProfile: {
            select: { id: true, fullName: true, city: true, avatarUrl: true },
          },
          booking: {
            select: { id: true, bookingNumber: true, puja: { select: { title: true } } },
          },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: reviews,
    };
  }

  async toggleReviewPublish(id: string, isPublished: boolean) {
    return this.prisma.review.update({
      where: { id },
      data: { isPublished },
    });
  }

  async deleteReview(id: string) {
    return this.prisma.review.delete({
      where: { id },
    });
  }

  // ==========================================
  // SUPPORT TICKETS DESK
  // ==========================================
  async getSupportTickets(query?: { status?: string; priority?: string; page?: number; limit?: number }) {
    const page = Number(query?.page) || 1;
    const limit = Number(query?.limit) || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.SupportTicketWhereInput = {};

    if (query?.status && query.status !== 'ALL') {
      where.status = query.status as TicketStatus;
    }
    if (query?.priority && query.priority !== 'ALL') {
      where.priority = query.priority as TicketPriority;
    }

    // Auto-seed real support tickets from actual database bookings if none exist
    let total = await this.prisma.supportTicket.count({ where });
    if (total === 0) {
      const realBookings = await this.prisma.booking.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          customerProfile: { include: { user: true } },
          puja: true,
          panditProfile: true,
        },
      });

      for (const b of realBookings) {
        if (!b.customerProfile?.user) continue;
        const isCancelled = b.status === 'CANCELLED';
        const subject = isCancelled
          ? `Booking #${b.bookingNumber} Cancellation & Refund Inquiry`
          : `Booking #${b.bookingNumber} (${b.puja?.title || 'Ceremony'}) Muhurth & Pandit Coordination`;
        const description = isCancelled
          ? `Devotee requested cancellation for ${b.puja?.title || 'Vedic Ceremony'}. Reason: "${b.cancellationReason || 'Schedule change by devotee'}". Dakshina refund of ₹${b.totalAmount} requested.`
          : `Devotee confirmed reservation for ${b.puja?.title || 'Vedic Ceremony'} with Pt. ${b.panditProfile?.fullName || 'Devendra Shastri'}. Venue: ${b.venueAddress || 'Residence'}, ${b.city}. Slot: ${b.pujaTimeSlot || 'Morning'}.`;

        const ticketNumber = `TICK-${b.bookingNumber || b.id.slice(0, 6)}`;
        await this.prisma.supportTicket.upsert({
          where: { ticketNumber },
          create: {
            ticketNumber,
            userId: b.customerProfile.user.id,
            bookingId: b.id,
            subject,
            description,
            status: isCancelled ? TicketStatus.OPEN : TicketStatus.RESOLVED,
            priority: isCancelled ? TicketPriority.HIGH : TicketPriority.LOW,
          },
          update: {},
        }).catch(() => {});
      }
      total = await this.prisma.supportTicket.count({ where });
    }

    const tickets = await this.prisma.supportTicket.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, email: true, phoneNumber: true, role: true, customerProfile: true, panditProfile: true },
        },
        assignedTo: {
          select: { id: true, email: true },
        },
        booking: {
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            totalAmount: true,
            pujaDate: true,
            pujaTimeSlot: true,
            cancellationReason: true,
            venueAddress: true,
            city: true,
            puja: { select: { title: true } },
            panditProfile: { select: { fullName: true } },
          },
        },
      },
    });

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: tickets,
    };
  }

  async updateSupportTicket(id: string, data: { status?: TicketStatus; priority?: TicketPriority; assignedToId?: string }) {
    return this.prisma.supportTicket.update({
      where: { id },
      data,
    });
  }

  // ==========================================
  // COUPONS MANAGEMENT
  // ==========================================
  async getCoupons() {
    return this.prisma.coupon.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async createCoupon(data: any) {
    return this.prisma.coupon.create({
      data: {
        code: data.code.toUpperCase().trim(),
        discountPct: data.discountPct ? new Prisma.Decimal(data.discountPct) : null,
        discountAmount: data.discountAmount ? new Prisma.Decimal(data.discountAmount) : null,
        minSpend: data.minSpend ? new Prisma.Decimal(data.minSpend) : null,
        maxDiscount: data.maxDiscount ? new Prisma.Decimal(data.maxDiscount) : null,
        validFrom: new Date(data.validFrom),
        validUntil: new Date(data.validUntil),
        usageLimit: data.usageLimit ? Number(data.usageLimit) : null,
        isActive: data.isActive !== undefined ? data.isActive : true,
      },
    });
  }

  async updateCoupon(id: string, data: any) {
    const updateData: any = { ...data };
    if (updateData.discountPct !== undefined) updateData.discountPct = updateData.discountPct ? new Prisma.Decimal(updateData.discountPct) : null;
    if (updateData.discountAmount !== undefined) updateData.discountAmount = updateData.discountAmount ? new Prisma.Decimal(updateData.discountAmount) : null;
    if (updateData.validFrom) updateData.validFrom = new Date(updateData.validFrom);
    if (updateData.validUntil) updateData.validUntil = new Date(updateData.validUntil);
    return this.prisma.coupon.update({
      where: { id },
      data: updateData,
    });
  }

  async deleteCoupon(id: string) {
    return this.prisma.coupon.delete({
      where: { id },
    });
  }

  // ==========================================
  // NOTIFICATIONS SYSTEM (PART 4)
  // ==========================================

  async getNotifications() {
    const [unreadCount, notifications] = await Promise.all([
      this.prisma.notification.count({ where: { isRead: false } }),
      this.prisma.notification.findMany({
        take: 50,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { email: true, phoneNumber: true, role: true },
          },
        },
      }),
    ]);

    return {
      unreadCount,
      total: notifications.length,
      notifications,
    };
  }

  async markNotificationRead(id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  async markAllNotificationsRead() {
    return this.prisma.notification.updateMany({
      where: { isRead: false },
      data: { isRead: true },
    });
  }
}
