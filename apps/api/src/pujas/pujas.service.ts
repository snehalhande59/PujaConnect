import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { calculateLocationPanchang } from '../horoscope/vedic-astrology.engine';
import { resolveBirthCoordinates } from '../horoscope/city-coordinates';

@Injectable()
export class PujasService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(params?: { categoryId?: string; search?: string }) {
    const where: Prisma.PujaWhereInput = {
      isActive: true,
      isDeleted: false,
    };

    if (params?.categoryId) {
      where.categoryId = params.categoryId;
    }

    if (params?.search) {
      where.OR = [
        { title: { contains: params.search.trim(), mode: 'insensitive' } },
        { titleMr: { contains: params.search.trim(), mode: 'insensitive' } },
        { description: { contains: params.search.trim(), mode: 'insensitive' } },
      ];
    }

    return this.prisma.puja.findMany({
      where,
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        kits: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
      orderBy: { title: 'asc' },
    });
  }

  async findByIdOrSlug(idOrSlug: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);
    
    const puja = await this.prisma.puja.findFirst({
      where: isUuid
        ? { id: idOrSlug, isActive: true, isDeleted: false }
        : { slug: idOrSlug, isActive: true, isDeleted: false },
      include: {
        category: true,
        kits: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        },
        samagriItems: {
          orderBy: { sortOrder: 'asc' },
        },
        mantras: {
          orderBy: { sortOrder: 'asc' },
        },
        vidhiSteps: {
          orderBy: { stepNumber: 'asc' },
        },
        panditServices: {
          where: { isActive: true, isApproved: true },
          include: {
            panditProfile: {
              select: {
                id: true,
                fullName: true,
                avatarUrl: true,
                experienceYears: true,
                averageRating: true,
                totalReviews: true,
                city: true,
                state: true,
                serviceAreas: true,
                languages: true,
                specializations: true,
                basePrice: true,
                travelCharges: true,
                additionalCharges: true,
                verificationStatus: true,
                isAvailable: true,
              },
            },
          },
        },
      },
    });

    if (!puja) {
      throw new NotFoundException('Puja ritual not found.');
    }

    return puja;
  }

  async getMuhurat(city = 'Pune', dateStr?: string) {
    const dateIso =
      dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
        ? dateStr
        : new Date().toISOString().slice(0, 10);
    const coords = resolveBirthCoordinates(city);
    const panchang = calculateLocationPanchang({
      dateIso,
      latitude: coords.latitude,
      longitude: coords.longitude,
      timezoneOffsetHours: 5.5,
    });
    return {
      city,
      latitude: coords.latitude,
      longitude: coords.longitude,
      timezone: 'Asia/Kolkata (IST)',
      date: dateIso,
      ...panchang,
      verificationNote:
        'Calculated from Surya-Chandra astronomical positions for the selected city. For Vivaha, Upanayana, Griha Pravesh, or Vastu Shanti, please confirm the final Lagna Muhurat with a qualified Guruji or local Panchang.',
    };
  }
}
