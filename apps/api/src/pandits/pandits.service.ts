import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AvailabilityService } from '../availability/availability.service';
import { VerificationStatus, Role } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { UploadDocumentDto } from './dto/upload-document.dto';

@Injectable()
export class PanditsService {
  private readonly logger = new Logger(PanditsService.name);
  private readonly uploadDir: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly availabilityService: AvailabilityService,
  ) {
    this.uploadDir = path.resolve(process.cwd(), 'uploads', 'pandit-documents');
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  /**
   * Public discovery: Browse verified Pandits with eligibility, location & real slot checks
   */
  async findPublicPandits(params?: {
    city?: string;
    search?: string;
    specialization?: string;
    language?: string;
    pujaId?: string;
    date?: string;
    timeSlot?: string;
  }) {
    const where: any = {
      verificationStatus: VerificationStatus.VERIFIED,
      isAvailable: true,
      user: { isActive: true, isDeleted: false },
    };

    if (params?.search) {
      where.OR = [
        { fullName: { contains: params.search.trim(), mode: 'insensitive' } },
        { bio: { contains: params.search.trim(), mode: 'insensitive' } },
      ];
    }

    if (params?.specialization && params.specialization !== 'All Rituals') {
      where.specializations = { has: params.specialization.trim() };
    }

    if (params?.language && params.language !== 'All Languages') {
      where.languages = { has: params.language.trim() };
    }

    // Resolve target puja if pujaId (UUID or slug) is supplied
    let targetPuja: any = null;
    if (params?.pujaId) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        params.pujaId,
      );
      targetPuja = await this.prisma.puja.findFirst({
        where: isUuid
          ? { id: params.pujaId, isActive: true, isDeleted: false }
          : { slug: params.pujaId, isActive: true, isDeleted: false },
        include: { category: { select: { name: true } } },
      });
    }

    const pandits = await this.prisma.panditProfile.findMany({
      where,
      include: {
        user: {
          select: { email: true, phoneNumber: true },
        },
        services: targetPuja
          ? {
              where: { pujaId: targetPuja.id },
            }
          : {
              where: { isActive: true, isApproved: true },
              include: { puja: { select: { id: true, title: true, slug: true } } },
            },
        reviewsReceived: {
          where: { isPublished: true },
          take: 3,
          orderBy: { createdAt: 'desc' },
          include: {
            customer: {
              select: {
                customerProfile: { select: { firstName: true, lastName: true } },
              },
            },
          },
        },
      },
      orderBy: { averageRating: 'desc' },
    });

    // Check if targetPuja has explicit PanditService mappings
    const hasExplicitServiceMappings = targetPuja
      ? pandits.some((p) =>
          p.services.some((s: any) => s.pujaId === targetPuja.id && s.isActive && s.isApproved),
        )
      : false;

    const pujaKeywords = targetPuja
      ? `${targetPuja.title} ${targetPuja.category?.name || ''}`
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((w) => w.length > 3 && !['puja', 'pooja', 'katha', 'path', 'with'].includes(w))
      : [];

    const cityFilter =
      params?.city && params.city !== 'All Cities' && params.city !== 'All'
        ? params.city.trim().toLowerCase()
        : null;

    const eligible = pandits.filter((p) => {
      // 1. Service / Puja eligibility
      if (targetPuja) {
        const ps = p.services.find((s: any) => s.pujaId === targetPuja.id);
        if (ps && (!ps.isActive || !ps.isApproved)) {
          return false;
        }
        if (hasExplicitServiceMappings) {
          if (!ps || !ps.isActive || !ps.isApproved) return false;
        } else if (pujaKeywords.length > 0) {
          const specText = (p.specializations || []).join(' ').toLowerCase();
          const bioText = (p.bio || '').toLowerCase();
          const matchesSpec = pujaKeywords.some(
            (kw) => specText.includes(kw) || bioText.includes(kw),
          );
          // Also allow general Vedic Puja specialists if specializations include "Vedic"
          const isGeneralVedic =
            specText.includes('vedic') || specText.includes('all puja') || specText.includes('shanti');
          if (!matchesSpec && !isGeneralVedic) return false;
        }
      }

      // 2. Location / Service Area eligibility
      if (cityFilter) {
        const cityMatch = (p.city || '').toLowerCase().includes(cityFilter);
        const stateMatch = (p.state || '').toLowerCase().includes(cityFilter);
        const areasMatch = (p.serviceAreas || []).some((area) => {
          const a = area.toLowerCase();
          return a.includes(cityFilter) || a.includes('pan india');
        });
        if (!cityMatch && !stateMatch && !areasMatch) return false;
      }

      return true;
    });

    // 3. Date & Slot availability check
    const results = await Promise.all(
      eligible.map(async (p) => {
        const nameParts = (p.fullName || '').trim().replace(/^Pt\.\s*/i, '').split(/\s+/);
        const firstName = nameParts[0] || 'Vedic';
        const lastName = nameParts.slice(1).join(' ') || 'Purohit';

        const serviceEntry: any = targetPuja
          ? p.services.find((s: any) => s.pujaId === targetPuja.id)
          : null;

        const basePujaFee = targetPuja ? Number(targetPuja.basePrice) : Number(p.basePrice || 0);
        const panditCustomRate = serviceEntry?.customPrice ? Number(serviceEntry.customPrice) : null;
        const travelCharges = Number(
          serviceEntry?.travelCharges ?? (p as any).travelCharges ?? 0,
        );
        const additionalCharges = Number(
          serviceEntry?.additionalCharges ?? (p as any).additionalCharges ?? 0,
        );

        let dayAvailability: any = null;
        let isAvailableForRequestedSlot = true;
        if (params?.date) {
          dayAvailability = await this.availabilityService
            .getPanditAvailabilityForDate(p.id, params.date)
            .catch(() => null);
          if (dayAvailability) {
            if (params.timeSlot) {
              const targetT = this.availabilityService.extractTime24(params.timeSlot);
              const matchedSlot = dayAvailability.slots.find(
                (sl: any) =>
                  sl.label.toLowerCase() === params.timeSlot!.trim().toLowerCase() ||
                  (targetT && sl.time24 === targetT),
              );
              isAvailableForRequestedSlot = matchedSlot
                ? Boolean(matchedSlot.available)
                : dayAvailability.availableCount > 0;
            } else {
              isAvailableForRequestedSlot = dayAvailability.availableCount > 0;
            }
          }
        }

        return {
          id: p.id,
          fullName: p.fullName,
          avatarUrl: p.avatarUrl,
          experienceYears: p.experienceYears,
          languages: p.languages,
          specializations: p.specializations,
          city: p.city,
          state: p.state,
          serviceAreas: p.serviceAreas,
          bio: p.bio,
          basePrice: panditCustomRate ?? Number(p.basePrice || basePujaFee),
          pujaCharges: basePujaFee,
          customPujaDakshina: panditCustomRate,
          travelCharges,
          additionalCharges,
          averageRating: Number(p.averageRating || 0),
          totalReviews: p.totalReviews,
          verificationStatus: p.verificationStatus,
          isAvailable: p.isAvailable,
          isAvailableForRequestedSlot,
          dayAvailability: dayAvailability
            ? {
                date: dayAvailability.date,
                availableCount: dayAvailability.availableCount,
                bookedCount: dayAvailability.bookedCount,
                slots: dayAvailability.slots,
              }
            : null,
          reviews: (p.reviewsReceived || []).map((r: any) => ({
            id: r.id,
            rating: r.rating,
            comment: r.comment,
            createdAt: r.createdAt,
            customerName: r.customer?.customerProfile
              ? `${r.customer.customerProfile.firstName} ${r.customer.customerProfile.lastName || ''}`.trim()
              : 'Verified Devotee',
          })),
          user: {
            firstName,
            lastName,
            email: p.user?.email || null,
          },
        };
      }),
    );

    if (params?.date && params?.timeSlot) {
      return results.filter((r) => r.isAvailableForRequestedSlot);
    }

    return results;
  }

  /**
   * Public Pandit Details by Profile ID
   */
  async findPublicPanditById(id: string) {
    const pandit = await this.prisma.panditProfile.findFirst({
      where: {
        id,
        verificationStatus: VerificationStatus.VERIFIED,
        user: { isActive: true, isDeleted: false },
      },
      include: {
        services: {
          include: {
            puja: {
              select: { id: true, title: true, slug: true, durationMinutes: true, basePrice: true },
            },
          },
        },
        reviewsReceived: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            customer: {
              select: {
                email: true,
                customerProfile: {
                  select: { firstName: true, lastName: true },
                },
              },
            },
          },
        },
      },
    });

    if (!pandit) {
      throw new NotFoundException('Verified Pandit profile not found.');
    }

    return pandit;
  }

  /**
   * Get the current authenticated Pandit's profile, verification status and documents
   */
  async getMyProfile(userId: string) {
    const profile = await this.prisma.panditProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phoneNumber: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
        },
        documents: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('Pandit profile not found for this account.');
    }

    return profile;
  }

  /**
   * Upload a verification document (Aadhaar, PAN, Vedic Certificate, Profile Photo)
   */
  async uploadDocument(
    userId: string,
    file: { originalname: string; mimetype: string; buffer: Buffer; size: number },
    dto: UploadDocumentDto,
  ) {
    if (!file) {
      throw new BadRequestException('Document file is required.');
    }

    const allowedMimeTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        'Invalid file type. Allowed formats: PDF, JPG, JPEG, PNG, WEBP.',
      );
    }

    const maxSizeBytes = 5 * 1024 * 1024; // 5 MB
    if (file.size > maxSizeBytes) {
      throw new BadRequestException('File size must not exceed 5MB.');
    }

    const profile = await this.prisma.panditProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Pandit profile not found.');
    }

    // Generate secure random filename
    const ext = path.extname(file.originalname).toLowerCase() || '.bin';
    const randomName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
    const destinationPath = path.join(this.uploadDir, randomName);

    // Save file securely to private storage directory
    fs.writeFileSync(destinationPath, file.buffer);
    this.logger.log(`Document saved to ${destinationPath} for pandit ${profile.id}`);

    // If PROFILE_PHOTO, update avatarUrl on the PanditProfile
    if (dto.documentType === 'PROFILE_PHOTO') {
      await this.prisma.panditProfile.update({
        where: { id: profile.id },
        data: {
          avatarUrl: `/api/v1/pandits/documents/file/${randomName}`,
        },
      });
    }

    // Create document record in database
    const document = await this.prisma.panditDocument.create({
      data: {
        panditProfileId: profile.id,
        documentType: dto.documentType,
        documentNumber: dto.documentNumber?.trim() || null,
        fileUrl: randomName,
        isVerified: false,
      },
    });

    return document;
  }

  /**
   * Get all uploaded documents for the current Pandit
   */
  async getMyDocuments(userId: string) {
    const profile = await this.prisma.panditProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Pandit profile not found.');
    }

    return this.prisma.panditDocument.findMany({
      where: { panditProfileId: profile.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Delete an unverified document
   */
  async deleteDocument(userId: string, documentId: string) {
    const profile = await this.prisma.panditProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Pandit profile not found.');
    }

    const document = await this.prisma.panditDocument.findUnique({
      where: { id: documentId },
    });

    if (!document) {
      throw new NotFoundException('Document not found.');
    }

    if (document.panditProfileId !== profile.id) {
      throw new ForbiddenException('You are not authorized to delete this document.');
    }

    if (document.isVerified) {
      throw new BadRequestException(
        'Verified documents cannot be deleted. Contact DevSutra admin support.',
      );
    }

    // Delete file from disk if exists
    const filePath = path.join(this.uploadDir, document.fileUrl);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (err) {
        this.logger.warn(`Could not remove file ${filePath}: ${err}`);
      }
    }

    await this.prisma.panditDocument.delete({
      where: { id: documentId },
    });

    return {
      success: true,
      message: 'Document deleted successfully.',
    };
  }

  /**
   * Resubmit profile for verification after fixing issues / uploading new documents
   */
  async resubmitVerification(userId: string) {
    const profile = await this.prisma.panditProfile.findUnique({
      where: { userId },
      include: {
        documents: true,
      },
    });

    if (!profile) {
      throw new NotFoundException('Pandit profile not found.');
    }

    if (profile.verificationStatus === VerificationStatus.VERIFIED) {
      throw new BadRequestException('Your profile is already verified.');
    }

    if (profile.documents.length === 0) {
      throw new BadRequestException(
        'Please upload at least one verification document (e.g., Aadhaar or Vedic Certificate) before resubmitting.',
      );
    }

    const updated = await this.prisma.panditProfile.update({
      where: { id: profile.id },
      data: {
        verificationStatus: VerificationStatus.PENDING,
        rejectionReason: null,
      },
      include: {
        documents: true,
      },
    });

    // Create notification for the Pandit
    await this.prisma.notification.create({
      data: {
        userId,
        title: 'Verification Resubmitted',
        message: 'Your verification documents have been resubmitted. DevSutra administrators will review your profile shortly.',
        type: 'SYSTEM',
        link: '/pandit/verification',
      },
    });

    return updated;
  }

  /**
   * Get file stream securely for preview or download
   */
  async getDocumentFile(userId: string, userRole: Role, documentId: string) {
    const document = await this.prisma.panditDocument.findUnique({
      where: { id: documentId },
      include: {
        panditProfile: true,
      },
    });

    if (!document) {
      throw new NotFoundException('Document record not found.');
    }

    // Check authorization: Admin can view any document; Pandit can view only their own
    if (userRole !== Role.ADMIN && document.panditProfile.userId !== userId) {
      throw new ForbiddenException('You do not have permission to view this document.');
    }

    const filePath = path.join(this.uploadDir, document.fileUrl);
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Document file not found on disk.');
    }

    const ext = path.extname(document.fileUrl).toLowerCase();
    let mimeType = 'application/octet-stream';
    if (ext === '.pdf') mimeType = 'application/pdf';
    else if (ext === '.jpg' || ext === '.jpeg') mimeType = 'image/jpeg';
    else if (ext === '.png') mimeType = 'image/png';
    else if (ext === '.webp') mimeType = 'image/webp';

    return {
      filePath,
      mimeType,
      fileName: document.fileUrl,
      documentType: document.documentType,
    };
  }

  /**
   * Get Pandit Dashboard Overview
   */
  async getMyDashboard(userId: string) {
    const profile = await this.prisma.panditProfile.findUnique({
      where: { userId },
      include: { user: true },
    });

    if (!profile) {
      throw new NotFoundException('Pandit profile not found.');
    }

    const [
      totalAssigned,
      pendingRequests,
      upcomingPujas,
      completedPujas,
      cancelledPujas,
      recentBookings,
      completedBookingsFee,
    ] = await Promise.all([
      this.prisma.booking.count({ where: { panditProfileId: profile.id } }),
      this.prisma.booking.count({
        where: { panditProfileId: profile.id, status: 'PENDING' },
      }),
      this.prisma.booking.count({
        where: { panditProfileId: profile.id, status: 'CONFIRMED' },
      }),
      this.prisma.booking.count({
        where: { panditProfileId: profile.id, status: 'COMPLETED' },
      }),
      this.prisma.booking.count({
        where: { panditProfileId: profile.id, status: 'CANCELLED' },
      }),
      this.prisma.booking.findMany({
        where: { panditProfileId: profile.id },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          puja: true,
          customerProfile: { include: { user: true } },
          payments: true,
        },
      }),
      this.prisma.booking.findMany({
        where: {
          panditProfileId: profile.id,
          status: { in: ['CONFIRMED', 'COMPLETED'] },
        },
        select: { pujaFee: true },
      }),
    ]);

    const totalEarnings = completedBookingsFee.reduce(
      (sum, b) => sum + Number(b.pujaFee || 0),
      0
    );

    return {
      profile: {
        id: profile.id,
        fullName: profile.fullName,
        avatarUrl: profile.avatarUrl,
        verificationStatus: profile.verificationStatus,
        isAvailable: profile.isAvailable,
        experienceYears: profile.experienceYears,
        city: profile.city,
      },
      stats: {
        totalAssigned,
        pendingRequests,
        upcomingPujas,
        completedPujas,
        cancelledPujas,
        totalEarnings,
      },
      recentBookings,
    };
  }

  /**
   * Get bookings assigned to current Pandit
   */
  async getMyBookings(userId: string, status?: string) {
    const profile = await this.prisma.panditProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Pandit profile not found.');
    }

    const where: any = { panditProfileId: profile.id };
    if (status && status.toUpperCase() !== 'ALL') {
      where.status = status.toUpperCase();
    }

    return this.prisma.booking.findMany({
      where,
      orderBy: { pujaDate: 'asc' },
      include: {
        puja: true,
        customerProfile: {
          include: {
            user: {
              select: { email: true, phoneNumber: true },
            },
          },
        },
        payments: true,
      },
    });
  }

  /**
   * Accept or reject an assigned booking
   */
  async respondToBooking(userId: string, bookingId: string, action: 'ACCEPT' | 'REJECT', reason?: string) {
    const profile = await this.prisma.panditProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Pandit profile not found.');
    }

    const booking = await this.prisma.booking.findFirst({
      where: { id: bookingId, panditProfileId: profile.id },
    });

    if (!booking) {
      throw new NotFoundException('Assigned booking not found.');
    }

    const newStatus = action === 'ACCEPT' ? 'CONFIRMED' : 'CANCELLED';

    return this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: newStatus as any,
        cancellationReason: action === 'REJECT' ? (reason || 'Rejected by Pandit') : null,
      },
      include: {
        puja: true,
        customerProfile: true,
      },
    });
  }

  /**
   * Toggle Pandit availability status
   */
  async toggleAvailability(userId: string, isAvailable: boolean) {
    const profile = await this.prisma.panditProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Pandit profile not found.');
    }

    return this.prisma.panditProfile.update({
      where: { id: profile.id },
      data: { isAvailable },
    });
  }

  async getAvailableSlots(panditId: string, dateStr: string, durationMinutes: number = 60) {
    if (![30, 60, 120].includes(durationMinutes)) {
      throw new BadRequestException('Duration must be 30, 60, or 120 minutes.');
    }
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      throw new BadRequestException('Valid date (YYYY-MM-DD) is required.');
    }

    const targetDate = new Date(`${dateStr}T00:00:00.000Z`);
    const todayUtc = new Date();
    todayUtc.setUTCHours(0, 0, 0, 0);
    if (targetDate < todayUtc) {
      throw new BadRequestException('Cannot fetch slots for past dates.');
    }

    const pandit = await this.prisma.panditProfile.findUnique({
      where: { id: panditId },
      include: { availabilities: true },
    });
    if (!pandit || !pandit.isAvailable) {
      return { panditId, date: dateStr, durationMinutes, slots: [] };
    }

    const dayNames = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const dayOfWeek = dayNames[targetDate.getUTCDay()];
    const dayAvail = pandit.availabilities.filter((a) => a.dayOfWeek === dayOfWeek && !a.isBooked);
    const windows =
      dayAvail.length > 0
        ? dayAvail.map((a) => ({ start: a.startTime, end: a.endTime }))
        : [{ start: '06:00', end: '20:00' }];

    const existingBookings = await this.prisma.booking.findMany({
      where: {
        panditProfileId: panditId,
        pujaDate: targetDate,
        status: { notIn: ['CANCELLED'] },
      },
      select: { pujaTimeSlot: true },
    });

    const toMinutes = (hhmm: string) => {
      const [h, m] = hhmm.split(':').map(Number);
      return (h || 0) * 60 + (m || 0);
    };
    const toHHMM = (mins: number) =>
      `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

    const bookedRanges = existingBookings.map((b) => {
      const start = toMinutes(b.pujaTimeSlot || '09:00');
      return { start, end: start + durationMinutes };
    });

    const slots: Array<{ startTime: string; endTime: string; available: boolean }> = [];
    for (const w of windows) {
      let cursor = toMinutes(w.start);
      const windowEnd = toMinutes(w.end);
      while (cursor + durationMinutes <= windowEnd) {
        const slotEnd = cursor + durationMinutes;
        const overlaps = bookedRanges.some((r) => cursor < r.end && slotEnd > r.start);
        slots.push({
          startTime: toHHMM(cursor),
          endTime: toHHMM(slotEnd),
          available: !overlaps,
        });
        cursor += 30;
      }
    }

    return { panditId, date: dateStr, durationMinutes, slots };
  }
}
