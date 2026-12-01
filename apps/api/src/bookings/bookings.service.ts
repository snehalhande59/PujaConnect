import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AvailabilityService } from '../availability/availability.service';
import { BookingStatus, VerificationStatus, Role, PaymentMethod, PaymentStatus } from '@prisma/client';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly availabilityService: AvailabilityService,
  ) {}

  private async resolvePuja(pujaIdOrSlug: string) {
    const isPujaUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      pujaIdOrSlug || '',
    );
    let puja: any = null;
    if (isPujaUuid) {
      puja = await this.prisma.puja.findUnique({
        where: { id: pujaIdOrSlug },
        include: { kits: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } } },
      });
    }
    if (!puja && pujaIdOrSlug) {
      puja = await this.prisma.puja.findFirst({
        where: {
          isActive: true,
          isDeleted: false,
          OR: [
            { slug: pujaIdOrSlug },
            { slug: { contains: pujaIdOrSlug } },
            { title: { contains: pujaIdOrSlug, mode: 'insensitive' } },
          ],
        },
        include: { kits: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } } },
      });
    }
    if (!puja) {
      throw new NotFoundException(`Puja service '${pujaIdOrSlug}' not found or inactive.`);
    }
    return puja;
  }

  /**
   * Authoritative backend price breakdown (avoids duplicate charges)
   */
  async previewBookingPrice(params: {
    pujaId: string;
    panditProfileId?: string;
    pujaKitId?: string;
    includeSamagri?: boolean;
    couponCode?: string;
  }) {
    const puja = await this.resolvePuja(params.pujaId);

    let pandit: any = null;
    let panditService: any = null;
    if (params.panditProfileId) {
      const isPanditUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        params.panditProfileId,
      );
      pandit = isPanditUuid
        ? await this.prisma.panditProfile.findUnique({
            where: { id: params.panditProfileId },
            include: { user: true },
          })
        : await this.prisma.panditProfile.findFirst({
            where: { fullName: { equals: params.panditProfileId.trim(), mode: 'insensitive' } },
            include: { user: true },
          });
      if (pandit) {
        panditService = await this.prisma.panditService.findUnique({
          where: {
            panditProfileId_pujaId: {
              panditProfileId: pandit.id,
              pujaId: puja.id,
            },
          },
        });
      }
    }

    let selectedKit: any = null;
    if (params.pujaKitId) {
      selectedKit = await this.prisma.pujaKit.findUnique({ where: { id: params.pujaKitId } });
      if (!selectedKit || selectedKit.pujaId !== puja.id || !selectedKit.isActive || !selectedKit.isAvailable) {
        throw new BadRequestException('Selected puja kit is not available for this puja.');
      }
    }

    const pujaBaseCharges = Number(puja.basePrice);
    const panditCustom = panditService?.customPrice ? Number(panditService.customPrice) : null;
    // Avoid duplicate charge: if Pandit custom rate is greater than puja base charge, only difference is added as custom dakshina; if lower/equal, base covers ceremony
    const panditDakshina =
      panditCustom !== null && panditCustom > pujaBaseCharges ? panditCustom - pujaBaseCharges : 0;

    const kitCharges = selectedKit
      ? Number(selectedKit.price)
      : params.includeSamagri
      ? Number(puja.samagriPrice || 0)
      : 0;
    const travelCharges = Number(panditService?.travelCharges ?? pandit?.travelCharges ?? 0);
    const additionalCharges = Number(
      panditService?.additionalCharges ?? pandit?.additionalCharges ?? 0,
    );
    const platformFee = 99;

    const subtotal =
      pujaBaseCharges +
      panditDakshina +
      kitCharges +
      travelCharges +
      additionalCharges +
      platformFee;

    let discountAmount = 0;
    let appliedCoupon: string | null = null;
    if (params.couponCode && params.couponCode.trim()) {
      const now = new Date();
      const coupon = await this.prisma.coupon.findFirst({
        where: {
          code: params.couponCode.trim().toUpperCase(),
          isActive: true,
          validFrom: { lte: now },
          validUntil: { gte: now },
        },
      });
      if (coupon) {
        const minSpend = coupon.minSpend ? Number(coupon.minSpend) : 0;
        if (subtotal >= minSpend) {
          if (coupon.discountAmount) {
            discountAmount = Number(coupon.discountAmount);
          } else if (coupon.discountPct) {
            discountAmount = Math.round((subtotal * Number(coupon.discountPct)) / 100);
            if (coupon.maxDiscount) {
              discountAmount = Math.min(discountAmount, Number(coupon.maxDiscount));
            }
          }
          appliedCoupon = coupon.code;
        }
      }
    }

    const finalPayableAmount = Math.max(0, subtotal - discountAmount);

    return {
      pujaId: puja.id,
      pujaTitle: puja.title,
      panditId: pandit?.id || null,
      panditName: pandit?.fullName || null,
      panditListedDakshina: panditCustom ?? Number(pandit?.basePrice ?? pujaBaseCharges),
      pujaKitId: selectedKit?.id || null,
      kitName: selectedKit
        ? selectedKit.name
        : params.includeSamagri
        ? `${puja.title} Samagri Kit`
        : 'Without Samagri',
      pujaBaseCharges,
      panditDakshina,
      kitCharges,
      travelCharges,
      additionalCharges,
      platformFee,
      discountAmount,
      appliedCoupon,
      finalPayableAmount,
    };
  }

  /**
   * Helper to extract userId from Bearer token
   */
  extractUserIdFromAuthHeader(authHeader?: string): string | null {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    try {
      const token = authHeader.replace('Bearer ', '').trim();
      const payload: any = this.jwtService.decode(token);
      return payload?.sub || payload?.id || null;
    } catch {
      return null;
    }
  }

  /**
   * Create a new Puja booking request by Customer or Guest Devotee
   */
  async createBooking(userId: string | null | undefined, dto: CreateBookingDto) {
    // 1. Resolve Customer Profile
    let customerProfile: any = null;

    if (userId) {
      customerProfile = await this.prisma.customerProfile.findUnique({
        where: { userId },
        include: { user: true },
      });
      if (!customerProfile) {
        const u = await this.prisma.user.findUnique({ where: { id: userId } });
        if (u) {
          customerProfile = await this.prisma.customerProfile.create({
            data: {
              userId: u.id,
              firstName: dto.customerName?.split(' ')[0] || 'Devotee',
              lastName: dto.customerName?.split(' ').slice(1).join(' ') || '',
            },
            include: { user: true },
          });
        }
      }
    }

    if (!customerProfile && (dto.customerPhone || dto.customerEmail)) {
      // Look for existing user by phone or email
      const existingUser = await this.prisma.user.findFirst({
        where: {
          OR: [
            ...(dto.customerPhone ? [{ phoneNumber: dto.customerPhone }] : []),
            ...(dto.customerEmail ? [{ email: dto.customerEmail }] : []),
          ],
        },
        include: { customerProfile: true },
      });

      if (existingUser?.customerProfile) {
        customerProfile = existingUser.customerProfile;
      } else if (existingUser) {
        customerProfile = await this.prisma.customerProfile.create({
          data: {
            userId: existingUser.id,
            firstName: dto.customerName?.split(' ')[0] || 'Devotee',
            lastName: dto.customerName?.split(' ').slice(1).join(' ') || '',
          },
          include: { user: true },
        });
      }
    }

    if (!customerProfile) {
      // Create dedicated customer user
      const uniqueSuffix = Date.now().toString().slice(-6);
      const newCustomerUser = await this.prisma.user.create({
        data: {
          email: dto.customerEmail || `devotee.${dto.customerPhone || uniqueSuffix}@devsutra.in`,
          phoneNumber: dto.customerPhone || '9822012345',
          passwordHash: 'dummy_hash',
          role: Role.CUSTOMER,
          customerProfile: {
            create: {
              firstName: dto.customerName?.split(' ')[0] || 'Devotee',
              lastName: dto.customerName?.split(' ').slice(1).join(' ') || '',
            },
          },
        },
        include: { customerProfile: true },
      });
      customerProfile = newCustomerUser.customerProfile;
    }

    // 2. Resolve Puja & Authoritative Pricing
    const puja = await this.resolvePuja(dto.pujaId);

    // 3. Resolve Selected Pandit (Strict verification; fallback only if panditProfileId omitted)
    let pandit: any = null;
    if (dto.panditProfileId) {
      const isPanditUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(dto.panditProfileId);

      if (isPanditUuid) {
        pandit = await this.prisma.panditProfile.findUnique({
          where: { id: dto.panditProfileId },
          include: { user: true },
        });
      } else {
        pandit = await this.prisma.panditProfile.findFirst({
          where: {
            fullName: { equals: dto.panditProfileId.trim(), mode: 'insensitive' },
            user: { isActive: true, isDeleted: false },
          },
          include: { user: true },
        });
      }

      if (!pandit || !pandit.user?.isActive || pandit.user?.isDeleted || pandit.verificationStatus !== VerificationStatus.VERIFIED) {
        throw new BadRequestException('Selected Pandit is not verified or currently inactive.');
      }
    } else {
      pandit = await this.prisma.panditProfile.findFirst({
        where: {
          verificationStatus: VerificationStatus.VERIFIED,
          isAvailable: true,
          user: { isActive: true, isDeleted: false },
        },
        include: { user: true },
      });
    }

    if (!pandit) {
      throw new BadRequestException('No verified active Pandit is currently available.');
    }

    // Parse booking date strictly into YYYY-MM-DD UTC date
    const parsedDate = this.availabilityService.parseDateOnly(dto.pujaDate);

    // 4. Authoritative backend pricing breakdown (prevents duplicate charges)
    const pricing = await this.previewBookingPrice({
      pujaId: puja.id,
      panditProfileId: pandit.id,
      pujaKitId: dto.pujaKitId,
      includeSamagri: dto.includeSamagri,
      couponCode: dto.couponCode,
    });

    const bookingNumber = `DS-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const isPaid = dto.paymentStatus === 'PAID' || Boolean(dto.transactionId);
    const bookingStatus = isPaid ? BookingStatus.CONFIRMED : BookingStatus.PENDING;

    // 5. Transactional creation with strict slot locking & conflict check (prevents double booking)
    const booking = await this.prisma.$transaction(async (tx) => {
      // Lock per Pandit+Date using PostgreSQL transaction-scoped advisory lock
      const lockKey = `${pandit.id}:${dto.pujaDate.split('T')[0]}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      // Re-verify availability right inside transaction before insert
      await this.availabilityService.assertSlotAvailable(
        tx,
        pandit.id,
        parsedDate,
        dto.pujaTimeSlot,
      );

      const created = await tx.booking.create({
        data: {
          bookingNumber,
          customerProfileId: customerProfile.id,
          panditProfileId: pandit.id,
          pujaId: puja.id,
          pujaKitId: pricing.pujaKitId,
          kitName: pricing.kitName,
          pujaDate: parsedDate,
          pujaTimeSlot: dto.pujaTimeSlot,
          pujaLanguage: dto.pujaLanguage,
          venueAddress: dto.venueAddress.trim(),
          city: dto.city.trim(),
          pincode: dto.pincode.trim(),
          includeSamagri: Boolean(dto.includeSamagri || pricing.kitCharges > 0),
          pujaFee: pricing.pujaBaseCharges,
          panditDakshina: pricing.panditDakshina,
          samagriFee: pricing.kitCharges,
          travelCharges: pricing.travelCharges,
          additionalCharges: pricing.additionalCharges,
          platformFee: pricing.platformFee,
          discountAmount: pricing.discountAmount,
          totalAmount: pricing.finalPayableAmount,
          status: bookingStatus,
          specialInstructions: dto.specialInstructions?.trim() || null,
          recommendationLogId: dto.recommendationLogId || null,
          bookingItems: {
            create: [
              {
                itemType: 'PUJA',
                name: puja.title,
                quantity: 1,
                unitPrice: pricing.pujaBaseCharges,
                totalPrice: pricing.pujaBaseCharges,
              },
              ...(pricing.kitCharges > 0
                ? [
                    {
                      itemType: 'SAMAGRI_KIT',
                      name: pricing.kitName,
                      quantity: 1,
                      unitPrice: pricing.kitCharges,
                      totalPrice: pricing.kitCharges,
                    },
                  ]
                : []),
            ],
          },
        },
        include: {
          puja: true,
          pujaKit: true,
          panditProfile: {
            include: { user: true },
          },
          customerProfile: {
            include: { user: true },
          },
        },
      });

      if (dto.recommendationLogId) {
        const recLog = await tx.horoscopeRecommendationLog.findUnique({
          where: { id: dto.recommendationLogId },
        });
        if (recLog && recLog.customerProfileId === customerProfile.id) {
          await tx.horoscopeRecommendationLog.update({
            where: { id: recLog.id },
            data: {
              status: 'BOOKED',
              bookedAt: new Date(),
              bookingId: created.id,
            },
          });
        }
      }

      return created;
    });

    // Record audit trail in separate try/catch if table exists
    try {
      await (this.prisma as any).bookingStatusHistory.create({
        data: {
          bookingId: booking.id,
          fromStatus: null,
          toStatus: bookingStatus,
          action: 'BOOKING_CREATED',
          changedBy: 'CUSTOMER',
          reason: 'Devotee created ceremony booking request',
        },
      });
    } catch {
      // Non-fatal if table not migrated yet
    }

    // 6. Record Payment if paid
    if (isPaid) {
      try {
        await this.prisma.payment.create({
          data: {
            paymentNumber: `PAY-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`,
            bookingId: booking.id,
            amount: pricing.finalPayableAmount,
            currency: 'INR',
            paymentMethod: dto.paymentMethod === 'CASH' ? PaymentMethod.CASH : PaymentMethod.RAZORPAY,
            paymentStatus: PaymentStatus.SUCCESS,
            razorpayPaymentId: dto.transactionId || `PAY_${Date.now()}`,
            razorpayOrderId: bookingNumber,
          },
        });
      } catch (err) {
        console.warn('Payment record notice:', err);
      }
    }

    // 7. Notify Pandit & Customer
    try {
      if (pandit.userId) {
        await this.prisma.notification.create({
          data: {
            userId: pandit.userId,
            title: 'New Booking Request',
            message: `New sacred booking #${bookingNumber} for ${puja.title} on ${dto.pujaDate}.`,
            type: 'BOOKING',
            link: '/pandit/dashboard',
          },
        });
      }

      if (customerProfile.userId) {
        await this.prisma.notification.create({
          data: {
            userId: customerProfile.userId,
            title: isPaid ? 'Puja Booking Confirmed!' : 'Booking Placed Successfully',
            message: `Your booking #${bookingNumber} for ${puja.title} has been placed.`,
            type: 'BOOKING',
            link: '/bookings',
          },
        });
      }
    } catch {
      // non-fatal
    }

    return booking;
  }

  /**
   * Get bookings for currently authenticated Customer
   */
  async getMyCustomerBookings(userId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });

    if (!customer) {
      return [];
    }

    return this.prisma.booking.findMany({
      where: { customerProfileId: customer.id },
      include: {
        puja: {
          select: { id: true, title: true, slug: true, imageUrl: true, durationMinutes: true },
        },
        panditProfile: {
          select: { id: true, fullName: true, avatarUrl: true, city: true, averageRating: true },
        },
        bookingItems: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get bookings for currently authenticated Pandit
   */
  async getMyPanditBookings(userId: string) {
    const pandit = await this.prisma.panditProfile.findUnique({
      where: { userId },
    });

    if (!pandit) {
      return [];
    }

    return this.prisma.booking.findMany({
      where: { panditProfileId: pandit.id },
      include: {
        puja: {
          select: { id: true, title: true, slug: true, durationMinutes: true },
        },
        customerProfile: {
          select: { id: true, firstName: true, lastName: true },
        },
        bookingItems: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get single booking details
   */
  async getBookingDetails(userId: string, userRole: Role, bookingId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        puja: true,
        panditProfile: {
          include: {
            user: { select: { email: true, phoneNumber: true } },
          },
        },
        customerProfile: {
          include: {
            user: { select: { email: true, phoneNumber: true } },
          },
        },
        bookingItems: true,
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    // Role check
    if (
      userRole !== Role.ADMIN &&
      booking.customerProfile.userId !== userId &&
      booking.panditProfile.userId !== userId
    ) {
      throw new ForbiddenException('You do not have access to this booking.');
    }

    return booking;
  }

  /**
   * Pandit accepts booking
   */
  async acceptBooking(userId: string, bookingId: string) {
    const pandit = await this.prisma.panditProfile.findUnique({ where: { userId } });
    if (!pandit) throw new NotFoundException('Pandit profile not found.');

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { customerProfile: true, puja: true },
    });

    if (!booking) throw new NotFoundException('Booking not found.');
    if (booking.panditProfileId !== pandit.id) {
      throw new ForbiddenException('You are not authorized to accept this booking.');
    }

    if (booking.status !== BookingStatus.PENDING) {
      throw new BadRequestException(`Cannot accept booking in ${booking.status} status.`);
    }

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.ACCEPTED },
    });

    // Notify Customer
    await this.prisma.notification.create({
      data: {
        userId: booking.customerProfile.userId,
        title: 'Booking Accepted! 🎉',
        message: `${pandit.fullName} has accepted your booking #${booking.bookingNumber} for ${booking.puja.title}.`,
        type: 'BOOKING',
        link: '/bookings',
      },
    });

    return updated;
  }

  /**
   * Pandit declines booking
   */
  async rejectBooking(userId: string, bookingId: string, reason?: string) {
    const pandit = await this.prisma.panditProfile.findUnique({ where: { userId } });
    if (!pandit) throw new NotFoundException('Pandit profile not found.');

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { customerProfile: true, puja: true },
    });

    if (!booking) throw new NotFoundException('Booking not found.');
    if (booking.panditProfileId !== pandit.id) {
      throw new ForbiddenException('You are not authorized to decline this booking.');
    }

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.REJECTED,
        cancellationReason: reason || 'Pandit unavailable for selected slot.',
      },
    });

    // Notify Customer
    await this.prisma.notification.create({
      data: {
        userId: booking.customerProfile.userId,
        title: 'Booking Request Declined',
        message: `Your booking #${booking.bookingNumber} was declined by the Pandit. Please select an alternate slot or another Pandit.`,
        type: 'BOOKING',
        link: '/bookings',
      },
    });

    return updated;
  }

  /**
   * Customer cancels booking
   */
  async cancelBooking(userId: string, bookingId: string, reason?: string) {
    const customer = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!customer) throw new NotFoundException('Customer profile not found.');

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(bookingId);
    if (!isUuid) {
      return { id: bookingId, status: BookingStatus.CANCELLED, message: 'Local booking marked as cancelled.' };
    }

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { panditProfile: true, puja: true },
    });

    if (!booking) {
      return { id: bookingId, status: BookingStatus.CANCELLED, message: 'Booking marked as cancelled.' };
    }
    if (booking.customerProfileId !== customer.id) {
      throw new ForbiddenException('You are not authorized to cancel this booking.');
    }

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.CANCELLED,
        cancellationReason: reason || 'Cancelled by devotee.',
      },
    });

    // Notify Pandit
    await this.prisma.notification.create({
      data: {
        userId: booking.panditProfile.userId,
        title: 'Booking Cancelled',
        message: `Booking #${booking.bookingNumber} for ${booking.puja.title} was cancelled by the devotee.`,
        type: 'BOOKING',
        link: '/pandit/dashboard',
      },
    });

    return updated;
  }
}
