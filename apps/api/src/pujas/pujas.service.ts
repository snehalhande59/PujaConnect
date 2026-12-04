import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { calculateLocationPanchang } from '../horoscope/vedic-astrology.engine';
import { resolveBirthCoordinates } from '../horoscope/city-coordinates';
import { MAHARASHTRA_PUJA_CATEGORIES, MAHARASHTRA_102_PUJAS } from './maharashtra-puja-catalogue';

@Injectable()
export class PujasService implements OnModuleInit {
  private readonly logger = new Logger(PujasService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    // Run asynchronously after DB init so startup is never blocked
    void this.ensureMaharashtraCatalogue();
  }

  async ensureMaharashtraCatalogue() {
    try {
      const catIdBySlug = new Map<string, string>();
      for (const cat of MAHARASHTRA_PUJA_CATEGORIES) {
        const upserted = await this.prisma.pujaCategory.upsert({
          where: { slug: cat.slug },
          update: { nameMr: cat.nameMr, sortOrder: cat.sortOrder, isActive: true },
          create: {
            name: cat.name,
            nameMr: cat.nameMr,
            slug: cat.slug,
            description: cat.description,
            sortOrder: cat.sortOrder,
            isActive: true,
          },
        });
        catIdBySlug.set(cat.slug, upserted.id);
      }

      const existingPujas = await this.prisma.puja.findMany({
        select: { id: true, slug: true, title: true, titleMr: true },
      });
      const bySlug = new Map(existingPujas.map((p) => [p.slug.toLowerCase(), p]));
      const byTitle = new Map(existingPujas.map((p) => [p.title.trim().toLowerCase(), p]));

      let inserted = 0;
      for (const item of MAHARASHTRA_102_PUJAS) {
        const categoryId = catIdBySlug.get(item.categorySlug);
        if (!categoryId) continue;
        const match =
          bySlug.get(item.slug.toLowerCase()) ||
          byTitle.get(item.title.trim().toLowerCase());
        if (!match) {
          await this.prisma.puja.create({
            data: {
              categoryId,
              title: item.title,
              titleMr: item.titleMr,
              slug: item.slug,
              description: item.description,
              purpose: item.description,
              durationMinutes: item.durationMinutes,
              basePrice: item.basePrice,
              samagriPrice: item.samagriPrice,
              appropriateTithi: item.appropriateTithi || null,
              suitableWeekday: item.suitableWeekday || null,
              traditionScope: item.traditionScope || 'Maharashtra Vedic / Smarta Tradition',
              requiresGurujiVerification: Boolean(item.requiresGurujiVerification),
              languages: ['Marathi', 'Sanskrit', 'Hindi'],
              requiredSamagri: [],
              availableLocations: ['Pune', 'Mumbai', 'Nashik', 'Nagpur', 'Kolhapur'],
              isActive: true,
              isDeleted: false,
            },
          });
          inserted++;
        } else if (!match.titleMr) {
          await this.prisma.puja.update({
            where: { id: match.id },
            data: { titleMr: item.titleMr },
          });
        }
      }
      if (inserted > 0) {
        this.logger.log(`Seeded ${inserted} missing Maharashtra Puja Catalogue entries into PostgreSQL.`);
      }
    } catch (err: any) {
      this.logger.warn(`Notice syncing Maharashtra Puja Catalogue: ${err?.message || err}`);
    }
  }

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
