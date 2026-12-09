import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { resolveBirthCoordinates } from './city-coordinates';
import {
  calculateVedicKundali,
  generatePersonalizedDailyHoroscope,
  calculateVimshottariDasha,
  generateHoroscopePeriods,
  analyzeDoshasAndYogas,
  calculateLocationPanchang,
  KundaliChartResult,
  PersonalizedHoroscopeResult,
  PlanetKey,
} from './vedic-astrology.engine';
import { calculateAshtakootMilan } from './ashtakoot.engine';
import { analyzePalmImages } from './palm-analysis.engine';
import { TWELVE_RASHI_GEMSTONES, RASHI_GEMSTONE_DISCLOSURE } from '../products/rashi-gemstone-mapping';
import {
  normalizeLang,
  translateTextsWithGemini,
  getLocalizedGemstoneAdviceText,
  buildDeterministicLocalizedHoroscope,
  localizePanchang,
} from './horoscope-localization';

export interface SaveBirthDetailsInput {
  birthDate: string; // YYYY-MM-DD
  birthTime: string; // HH:mm
  birthPlace: string;
  birthLatitude?: number;
  birthLongitude?: number;
  birthTimezone?: string;
  gender?: string;
  fullName?: string;
}

@Injectable()
export class HoroscopeService {
  constructor(private readonly prisma: PrismaService) {}

  private resolveProfileDisplayName(profile: any): {
    firstName: string;
    lastName: string;
    fullName: string;
  } {
    const rawFirst = (profile?.firstName || '').trim();
    const rawLast = (profile?.lastName || '').trim();
    const isDefaultDevotee = !rawFirst || rawFirst.toLowerCase() === 'devotee';
    const addrFullName = (profile?.addresses?.[0]?.fullName || '').trim();

    if (
      isDefaultDevotee &&
      addrFullName &&
      addrFullName.toLowerCase() !== 'devotee' &&
      addrFullName.toLowerCase() !== 'sacred devotee'
    ) {
      const parts = addrFullName.split(/\s+/);
      const firstName = parts[0] || 'Devotee';
      const lastName = parts.slice(1).join(' ');
      return {
        firstName,
        lastName,
        fullName: `${firstName} ${lastName}`.trim(),
      };
    }

    const fullName = `${rawFirst} ${rawLast}`.trim() || 'Devotee';
    return {
      firstName: rawFirst || 'Devotee',
      lastName: rawLast,
      fullName,
    };
  }

  private async ensureCustomerProfile(userId: string) {
    let profile = await this.prisma.customerProfile.findUnique({
      where: { userId },
      include: {
        user: { select: { id: true, email: true, phoneNumber: true } },
        kundali: true,
        addresses: { orderBy: { isDefault: 'desc' } },
      },
    });

    if (!profile) {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user) throw new NotFoundException('Customer user account not found.');
      profile = await this.prisma.customerProfile.create({
        data: {
          userId,
          firstName: user.email.split('@')[0] || 'Devotee',
          lastName: '',
        },
        include: {
          user: { select: { id: true, email: true, phoneNumber: true } },
          kundali: true,
          addresses: { orderBy: { isDefault: 'desc' } },
        },
      });
    } else if (!profile.firstName || profile.firstName.trim().toLowerCase() === 'devotee') {
      const resolved = this.resolveProfileDisplayName(profile);
      if (resolved.firstName.toLowerCase() !== 'devotee') {
        profile = await this.prisma.customerProfile.update({
          where: { id: profile.id },
          data: {
            firstName: resolved.firstName,
            lastName: resolved.lastName,
          },
          include: {
            user: { select: { id: true, email: true, phoneNumber: true } },
            kundali: true,
            addresses: { orderBy: { isDefault: 'desc' } },
          },
        });
      }
    }

    return profile;
  }

  /**
   * Save or update authenticated customer's birth details & compute real Vedic Kundali
   */
  async saveBirthDetails(userId: string, input: SaveBirthDetailsInput) {
    const birthDateStr = (input.birthDate || '').trim();
    const birthTimeStr = (input.birthTime || '').trim();
    const birthPlaceStr = (input.birthPlace || '').trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDateStr)) {
      throw new BadRequestException('Birth date must be in YYYY-MM-DD format.');
    }
    const parsedDate = new Date(`${birthDateStr}T00:00:00.000Z`);
    if (isNaN(parsedDate.getTime())) {
      throw new BadRequestException('Invalid birth date provided.');
    }

    if (!/^\d{1,2}:\d{2}$/.test(birthTimeStr)) {
      throw new BadRequestException('Birth time must be in HH:mm (24-hour) format.');
    }
    const [hh, mm] = birthTimeStr.split(':').map(Number);
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) {
      throw new BadRequestException('Birth time hours (00-23) or minutes (00-59) out of range.');
    }
    const normalizedTime = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

    if (birthPlaceStr.length < 2) {
      throw new BadRequestException('Birth place / city is required.');
    }

    const profile = await this.ensureCustomerProfile(userId);
    const trimmedName = (input.fullName || '').trim();
    if (
      trimmedName &&
      trimmedName.toLowerCase() !== 'devotee' &&
      trimmedName.toLowerCase() !== 'sacred devotee'
    ) {
      const parts = trimmedName.split(/\s+/);
      const nextFirst = parts[0];
      const nextLast = parts.slice(1).join(' ');
      if (nextFirst && (nextFirst !== profile.firstName || nextLast !== profile.lastName)) {
        await this.prisma.customerProfile.update({
          where: { id: profile.id },
          data: { firstName: nextFirst, lastName: nextLast },
        });
      }
    }

    let coords = resolveBirthCoordinates(
      birthPlaceStr,
      input.birthLatitude,
      input.birthLongitude,
      input.birthTimezone,
    );

    if (!input.birthLatitude && !input.birthLongitude && birthPlaceStr) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3000);
        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(birthPlaceStr)}`,
          {
            headers: { 'User-Agent': 'DevSutraApp/1.0 (https://devsutra.in)' },
            signal: controller.signal,
          },
        );
        clearTimeout(timer);
        if (geoRes.ok) {
          const geoData = (await geoRes.json()) as any[];
          if (Array.isArray(geoData) && geoData[0]?.lat && geoData[0]?.lon) {
            coords = {
              ...coords,
              latitude: Number(parseFloat(geoData[0].lat).toFixed(4)),
              longitude: Number(parseFloat(geoData[0].lon).toFixed(4)),
            };
          }
        }
      } catch {
        // Fallback to resolveBirthCoordinates if geocoding times out
      }
    }

    const chart = calculateVedicKundali({
      birthDate: birthDateStr,
      birthTime: normalizedTime,
      latitude: coords.latitude,
      longitude: coords.longitude,
      timezoneOffsetHours: coords.timezoneOffsetHours,
    });

    const saved = await this.prisma.customerKundali.upsert({
      where: { customerProfileId: profile.id },
      update: {
        birthDate: parsedDate,
        birthTime: normalizedTime,
        birthPlace: coords.name,
        birthLatitude: coords.latitude,
        birthLongitude: coords.longitude,
        birthTimezone: coords.timezone,
        gender: input.gender?.trim() || profile.kundali?.gender || null,
        moonSign: chart.moonSign,
        moonSignLord: chart.moonSignLord,
        nakshatra: chart.nakshatra,
        nakshatraPada: chart.nakshatraPada,
        ascendant: chart.ascendant,
        ascendantLord: chart.ascendantLord,
        sunSign: chart.sunSign,
        planetaryPositions: chart.planets as any,
        houses: chart.houses as any,
        doshaSummary: {
          manglikDosh: chart.manglikDosh,
          kaalSarpDosh: chart.kaalSarpDosh,
          sadeSati: chart.sadeSati,
          currentMahadasha: chart.currentMahadasha,
          currentAntardasha: chart.currentAntardasha,
        } as any,
        isComplete: true,
        calculatedAt: new Date(),
      },
      create: {
        customerProfileId: profile.id,
        birthDate: parsedDate,
        birthTime: normalizedTime,
        birthPlace: coords.name,
        birthLatitude: coords.latitude,
        birthLongitude: coords.longitude,
        birthTimezone: coords.timezone,
        gender: input.gender?.trim() || null,
        moonSign: chart.moonSign,
        moonSignLord: chart.moonSignLord,
        nakshatra: chart.nakshatra,
        nakshatraPada: chart.nakshatraPada,
        ascendant: chart.ascendant,
        ascendantLord: chart.ascendantLord,
        sunSign: chart.sunSign,
        planetaryPositions: chart.planets as any,
        houses: chart.houses as any,
        doshaSummary: {
          manglikDosh: chart.manglikDosh,
          kaalSarpDosh: chart.kaalSarpDosh,
          sadeSati: chart.sadeSati,
          currentMahadasha: chart.currentMahadasha,
          currentAntardasha: chart.currentAntardasha,
        } as any,
        isComplete: true,
        calculatedAt: new Date(),
      },
    });

    return {
      saved,
      chart,
    };
  }

  private async findDynamicPujasByKeywords(keywords: string[], excludeIds: string[] = [], limit = 2) {
    if (!keywords.length) return [];
    return this.prisma.puja.findMany({
      where: {
        isActive: true,
        isDeleted: false,
        id: excludeIds.length ? { notIn: excludeIds } : undefined,
        OR: keywords.map((kw) => ({
          title: { contains: kw, mode: 'insensitive' as const },
        })),
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        kits: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
      },
      take: limit,
    });
  }

  /**
   * Evaluate a single Admin-configured astrological recommendation rule against real customer chart + transits
   */
  private evaluateRuleForChart(
    rule: any,
    chart: KundaliChartResult,
    horoscope: PersonalizedHoroscopeResult,
  ): { matched: boolean; factors: string[]; explanation: string } {
    const planetKey = (rule.planet || '').toUpperCase() as PlanetKey;
    const conditionType = (rule.conditionType || '').toUpperCase();
    const config: any = rule.conditionConfig || {};
    const natalPlanet = chart.planets.find((p) => p.planet === planetKey);
    const transitPlanet = horoscope.transits.find((t) => t.planet === planetKey);

    const factors: string[] = [];
    let matched = false;

    if (conditionType === 'DEBILITATED' && natalPlanet) {
      if (natalPlanet.dignity === 'DEBILITATED') {
        matched = true;
        factors.push(`${natalPlanet.label} is debilitated in ${natalPlanet.signName} (House ${natalPlanet.house})`);
      }
    } else if (conditionType === 'TRIK_HOUSE' && natalPlanet) {
      const targetHouses: number[] = Array.isArray(config.targetHouses) && config.targetHouses.length > 0
        ? config.targetHouses
        : [6, 8, 12];
      if (targetHouses.includes(natalPlanet.house)) {
        matched = true;
        factors.push(`${natalPlanet.label} is placed in House ${natalPlanet.house} (${natalPlanet.signName})`);
      }
    } else if (conditionType === 'AFFLICTED' && natalPlanet) {
      const matchTransit = Boolean(config.includeTransitStress) && transitPlanet?.effect === 'SENSITIVE';
      const matchDasha = Boolean(config.includeDasha) &&
        (chart.currentMahadasha.toUpperCase().includes(planetKey) ||
          chart.currentAntardasha.toUpperCase().includes(planetKey));
      if (natalPlanet.isAfflicted || natalPlanet.dignity === 'ENEMY' || matchTransit || matchDasha) {
        matched = true;
        if (natalPlanet.afflictionReasons.length > 0) {
          factors.push(...natalPlanet.afflictionReasons);
        } else if (natalPlanet.dignity === 'ENEMY') {
          factors.push(`${natalPlanet.label} occupies an inimical sign (${natalPlanet.signName}) in House ${natalPlanet.house}`);
        }
        if (matchTransit && transitPlanet) {
          factors.push(`Today's ${transitPlanet.label} transit in ${transitPlanet.transitSign} (House ${transitPlanet.houseFromMoon} from Rashi) adds sensitivity`);
        }
        if (matchDasha) {
          factors.push(`Active planetary period: ${chart.currentMahadasha} Mahadasha / ${chart.currentAntardasha} Antardasha`);
        }
      }
    } else if (conditionType === 'TRANSIT_STRESS' && transitPlanet) {
      if (transitPlanet.effect === 'SENSITIVE') {
        matched = true;
        factors.push(transitPlanet.note);
      }
    } else if (conditionType === 'MANGLIK') {
      if (chart.manglikDosh.status !== 'NONE') {
        matched = true;
        factors.push(chart.manglikDosh.explanation);
      }
    } else if (conditionType === 'KAAL_SARP') {
      if (chart.kaalSarpDosh.present) {
        matched = true;
        factors.push(chart.kaalSarpDosh.explanation);
      }
    } else if (conditionType === 'SADE_SATI') {
      if (chart.sadeSati.active || chart.sadeSati.phase.includes('Dhaiya')) {
        matched = true;
        factors.push(chart.sadeSati.explanation);
      }
    } else if (conditionType === 'DASHA') {
      if (
        chart.currentMahadasha.toUpperCase().includes(planetKey) ||
        chart.currentAntardasha.toUpperCase().includes(planetKey)
      ) {
        matched = true;
        factors.push(`Currently running ${chart.currentMahadasha} Mahadasha • ${chart.currentAntardasha} Antardasha`);
      }
    }

    if (!matched) {
      return { matched: false, factors: [], explanation: '' };
    }

    const explanation = `${rule.reasonTemplate} (${factors.join('; ')})`;
    return { matched: true, factors, explanation };
  }

  async translateDynamicTexts(texts: string[], targetLang: string) {
    const lang = normalizeLang(targetLang);
    const translated = await translateTextsWithGemini(texts, lang);
    return { lang, translations: translated };
  }

  /**
   * Get authenticated customer's personalized horoscope, Kundali summary, and recommended pujas
   */
  async getMyHoroscope(userId: string, langInput?: string) {
    const lang = normalizeLang(langInput);
    const profile = await this.ensureCustomerProfile(userId);
    const kundali = profile.kundali;

    const resolvedName = this.resolveProfileDisplayName(profile);
    const fullName = resolvedName.fullName;
    const missingFields: string[] = [];
    if (!kundali?.birthDate) missingFields.push('birthDate');
    if (!kundali?.birthTime) missingFields.push('birthTime');
    if (!kundali?.birthPlace) missingFields.push('birthPlace');

    if (!kundali || !kundali.isComplete || missingFields.length > 0) {
      return {
        profileComplete: false,
        missingFields,
        customer: {
          id: profile.id,
          userId: profile.userId,
          fullName,
          firstName: resolvedName.firstName,
          lastName: resolvedName.lastName,
          city: profile.city || profile.addresses?.[0]?.city || null,
          state: profile.state || profile.addresses?.[0]?.state || null,
        },
        birthDetails: kundali
          ? {
              birthDate: kundali.birthDate ? kundali.birthDate.toISOString().split('T')[0] : null,
              birthTime: kundali.birthTime,
              birthPlace: kundali.birthPlace,
              gender: kundali.gender,
            }
          : null,
        kundali: null,
        horoscope: null,
        recommendations: [],
        message:
          'Complete your birth date, birth time, and birth place to unlock your authentic Vedic Kundali, daily personalized horoscope, and chart-backed pooja guidance.',
      };
    }

    const birthDateStr = kundali.birthDate!.toISOString().split('T')[0];
    const birthTimeStr = kundali.birthTime!;
    const coords = resolveBirthCoordinates(
      kundali.birthPlace!,
      kundali.birthLatitude ? Number(kundali.birthLatitude) : undefined,
      kundali.birthLongitude ? Number(kundali.birthLongitude) : undefined,
      kundali.birthTimezone,
    );

    const chart = calculateVedicKundali({
      birthDate: birthDateStr,
      birthTime: birthTimeStr,
      latitude: coords.latitude,
      longitude: coords.longitude,
      timezoneOffsetHours: coords.timezoneOffsetHours,
    });

    const horoscope = generatePersonalizedDailyHoroscope(chart, new Date());

    // Fetch active admin-configured rules with full puja details and active kits
    const activeRules = await this.prisma.horoscopeRecommendationRule.findMany({
      where: {
        isActive: true,
        puja: { isActive: true, isDeleted: false },
      },
      include: {
        puja: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
            kits: {
              where: { isActive: true },
              orderBy: { sortOrder: 'asc' },
            },
          },
        },
      },
      orderBy: { priority: 'asc' },
    });

    const matchedEntries: Array<{
      rule: any;
      factors: string[];
      explanation: string;
    }> = [];
    const seenPujaIds = new Set<string>();

    for (const rule of activeRules) {
      if (seenPujaIds.has(rule.pujaId)) continue;
      const evaluation = this.evaluateRuleForChart(rule, chart, horoscope);
      if (evaluation.matched) {
        seenPujaIds.add(rule.pujaId);
        matchedEntries.push({
          rule,
          factors: evaluation.factors,
          explanation: evaluation.explanation,
        });
      }
    }

    const todayDateOnly = new Date(`${horoscope.date}T00:00:00.000Z`);
    const recommendations = [];

    for (const item of matchedEntries) {
      const { rule, factors, explanation } = item;
      const puja = rule.puja;

      // Deduplicated log per customer + puja + date so analytics counts stay authentic
      let log = await this.prisma.horoscopeRecommendationLog.findUnique({
        where: {
          customerProfileId_pujaId_generatedDate: {
            customerProfileId: profile.id,
            pujaId: puja.id,
            generatedDate: todayDateOnly,
          },
        },
      });

      if (!log) {
        log = await this.prisma.horoscopeRecommendationLog.create({
          data: {
            customerProfileId: profile.id,
            ruleId: rule.id,
            pujaId: puja.id,
            chartFactors: factors,
            explanation,
            status: 'GENERATED',
            generatedDate: todayDateOnly,
          },
        });
      }

      recommendations.push({
        recommendationLogId: log.id,
        ruleId: rule.id,
        ruleTitle: rule.title,
        planet: rule.planet,
        conditionType: rule.conditionType,
        whyRecommended: rule.reasonTemplate,
        astrologicalExplanation: rule.astrologicalExplanation,
        planetaryFactors: factors,
        traditionalBenefits:
          rule.traditionalBenefits?.length > 0
            ? rule.traditionalBenefits
            : puja.benefits || [],
        puja: {
          id: puja.id,
          title: puja.title,
          slug: puja.slug,
          description: puja.description,
          vidhi: puja.vidhi,
          benefits: puja.benefits,
          durationMinutes: puja.durationMinutes,
          basePrice: Number(puja.basePrice),
          samagriPrice: Number(puja.samagriPrice),
          requiredSamagri: puja.requiredSamagri,
          availableLocations: puja.availableLocations,
          imageUrl: puja.imageUrl,
          category: puja.category,
          kits: puja.kits.map((k: any) => ({
            id: k.id,
            kitType: k.kitType,
            name: k.name,
            description: k.description,
            price: Number(k.price),
            includedItems: k.includedItems || [],
            isAvailable: k.isAvailable,
          })),
        },
      });
    }

    const dynamicKeywords: string[] = [];
    if (chart.kaalSarpDosh?.present) dynamicKeywords.push('Kalsarpa', 'Navgraha');
    if (chart.manglikDosh?.status !== 'NONE') dynamicKeywords.push('Hanuman', 'Mangala', 'Navgraha');
    if (chart.sadeSati?.active) dynamicKeywords.push('Mahamrityunjaya', 'Rudrabhishek', 'Shani');
    const mahaUpper = String(chart.currentMahadasha || '').toUpperCase();
    if (mahaUpper.includes('SHUKRA')) dynamicKeywords.push('Lakshmi', 'Mahalakshmi');
    else if (mahaUpper.includes('GURU')) dynamicKeywords.push('Satyanarayan', 'Datta', 'Vishnu');
    else if (mahaUpper.includes('SURYA')) dynamicKeywords.push('Surya', 'Ganpati');
    else if (mahaUpper.includes('BUDHA')) dynamicKeywords.push('Ganesh', 'Ganpati');
    else if (mahaUpper.includes('CHANDRA')) dynamicKeywords.push('Rudrabhishek', 'Somvar');
    else if (mahaUpper.includes('MANGAL')) dynamicKeywords.push('Hanuman', 'Navgraha');
    else dynamicKeywords.push('Ganpati', 'Satyanarayan', 'Navgraha');

    if (recommendations.length < 3) {
      const extraPujas = await this.findDynamicPujasByKeywords(
        dynamicKeywords,
        Array.from(seenPujaIds),
        3 - recommendations.length,
      );
      for (const ep of extraPujas) {
        seenPujaIds.add(ep.id);
        recommendations.push({
          recommendationLogId: null,
          ruleId: null,
          ruleTitle: `${chart.moonSign} • ${chart.currentMahadasha} Dasha`,
          planet: chart.currentMahadasha,
          conditionType: 'CHART_MATCH',
          whyRecommended: `Matched to your ${chart.moonSign} Rashi, ${chart.nakshatra} Nakshatra, and ${chart.currentMahadasha} Mahadasha.`,
          astrologicalExplanation: `Selected dynamically from DevSutra's 102 Vedic Pujas for ${chart.moonSign} (${chart.ascendant} Lagna).`,
          planetaryFactors: [
            `Moon Rashi: ${chart.moonSign}`,
            `Active Mahadasha: ${chart.currentMahadasha}`,
          ],
          traditionalBenefits: ep.benefits || [],
          puja: {
            id: ep.id,
            title: ep.title,
            slug: ep.slug,
            description: ep.description,
            vidhi: ep.vidhi,
            benefits: ep.benefits,
            durationMinutes: ep.durationMinutes,
            basePrice: Number(ep.basePrice),
            samagriPrice: Number(ep.samagriPrice),
            requiredSamagri: ep.requiredSamagri,
            availableLocations: ep.availableLocations,
            imageUrl: ep.imageUrl,
            category: ep.category,
            kits: ep.kits.map((k: any) => ({
              id: k.id,
              kitType: k.kitType,
              name: k.name,
              description: k.description,
              price: Number(k.price),
              includedItems: k.includedItems || [],
              isAvailable: k.isAvailable,
            })),
          },
        });
      }
    }

    return {
      profileComplete: true,
      missingFields: [],
      customer: {
        id: profile.id,
        userId: profile.userId,
        fullName,
        firstName: resolvedName.firstName,
        lastName: resolvedName.lastName,
        city: profile.city || profile.addresses?.[0]?.city || null,
        state: profile.state || profile.addresses?.[0]?.state || null,
      },
      birthDetails: {
        birthDate: birthDateStr,
        birthTime: birthTimeStr,
        birthPlace: kundali.birthPlace,
        birthLatitude: kundali.birthLatitude ? Number(kundali.birthLatitude) : coords.latitude,
        birthLongitude: kundali.birthLongitude ? Number(kundali.birthLongitude) : coords.longitude,
        birthTimezone: kundali.birthTimezone || coords.timezone,
        gender: kundali.gender,
      },
      kundali: chart,
      doshasAndYogas: analyzeDoshasAndYogas(chart),
      panchang: localizePanchang(
        calculateLocationPanchang({
          dateIso: new Date().toISOString().slice(0, 10),
          latitude: kundali.birthLatitude ? Number(kundali.birthLatitude) : coords.latitude,
          longitude: kundali.birthLongitude ? Number(kundali.birthLongitude) : coords.longitude,
          timezoneOffsetHours: coords.timezoneOffsetHours,
        }),
        lang,
      ),
      dasha: (() => {
        const moonPl = (chart.planets || []).find((p: any) => p.planet === 'CHANDRA' || p.planet === 'MOON');
        return calculateVimshottariDasha({
          moonLongitude: moonPl ? moonPl.longitude : 0,
          birthDateIso: birthDateStr,
        });
      })(),
      horoscope: await (async () => {
        if (lang === 'en') return horoscope;
        const hasGemini = Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
        if (!hasGemini) {
          return buildDeterministicLocalizedHoroscope({ lang, chart, horoscope });
        }
        const [
          headline,
          generalOverview,
          careerAnalysis,
          financeAnalysis,
          relationshipsAnalysis,
          healthAnalysis,
          guidanceNote,
          chandraSummary,
        ] = await translateTextsWithGemini(
          [
            horoscope.headline,
            horoscope.generalOverview,
            horoscope.careerAnalysis,
            horoscope.financeAnalysis,
            horoscope.relationshipsAnalysis,
            horoscope.healthAnalysis,
            horoscope.guidanceNote,
            horoscope.chandraBala.summary,
          ],
          lang,
        );
        // If Gemini returned untranslated English, apply deterministic Vedic localization
        if (headline === horoscope.headline && generalOverview === horoscope.generalOverview) {
          return buildDeterministicLocalizedHoroscope({ lang, chart, horoscope });
        }
        return {
          ...horoscope,
          headline,
          generalOverview,
          careerAnalysis,
          financeAnalysis,
          relationshipsAnalysis,
          healthAnalysis,
          guidanceNote,
          chandraBala: {
            ...horoscope.chandraBala,
            summary: chandraSummary,
          },
        };
      })(),
      horoscopePeriods: (() => {
        const moonPl = (chart.planets || []).find((p: any) => p.planet === 'CHANDRA' || p.planet === 'MOON');
        const dasha = calculateVimshottariDasha({
          moonLongitude: moonPl ? moonPl.longitude : 0,
          birthDateIso: birthDateStr,
        });
        return generateHoroscopePeriods({ kundali: chart, dasha });
      })(),
      recommendations,
      ...(await (async () => {
        const rashiMapping =
          TWELVE_RASHI_GEMSTONES[chart.moonSignIndex] ||
          TWELVE_RASHI_GEMSTONES[0];

        const planets = Array.from(
          new Set(
            [
              rashiMapping.rulingPlanet,
              ...recommendations.map((r: any) => String(r.planet || '').trim()),
            ].filter(Boolean),
          ),
        );

        const products =
          planets.length > 0
            ? await this.prisma.product.findMany({
                where: {
                  isActive: true,
                  isDeleted: false,
                  awaitingImage: false,
                  productType: { in: ['GEMSTONE', 'RUDRAKSHA', 'PUJA_KIT'] },
                  OR: planets.map((planet) => ({
                    planetAssociation: { contains: planet, mode: 'insensitive' as const },
                  })),
                },
                include: {
                  variants: { where: { isActive: true }, orderBy: { price: 'asc' } },
                },
                take: 8,
              })
            : [];

        const recommendedProducts = products.map((prod) => {
          const matchedRec = recommendations.find((r: any) =>
            String(prod.planetAssociation || '')
              .toLowerCase()
              .includes(String(r.planet || '').toLowerCase()),
          );
          return {
            product: prod,
            planet: matchedRec?.planet || prod.planetAssociation || rashiMapping.rulingPlanet,
            reason:
              matchedRec?.reason ||
              matchedRec?.astrologicalExplanation ||
              getLocalizedGemstoneAdviceText({
                lang,
                moonSign: chart.moonSign,
                ascendant: chart.ascendant,
                rulingPlanet: rashiMapping.rulingPlanet,
                gemstoneEn: rashiMapping.gemstoneEn,
                gemstoneMr: rashiMapping.gemstoneMr,
              }),
            kundaliFactors: matchedRec?.kundaliFactors || [
              `Moon Sign: ${chart.moonSign}`,
              `Lagna: ${chart.ascendant}`,
            ],
          };
        });

        const primaryGemProduct =
          products.find(
            (p) =>
              String(p.productType || '').toUpperCase() === 'GEMSTONE' &&
              (String(p.planetAssociation || '').toLowerCase().includes(rashiMapping.rulingPlanet.toLowerCase()) ||
                rashiMapping.gemstoneKeywords.some((kw) => p.name.toLowerCase().includes(kw.toLowerCase()))),
          ) ||
          products.find((p) => String(p.productType || '').toUpperCase() === 'GEMSTONE') ||
          null;

        const kundaliGemstoneAdvice = {
          rashiKey: rashiMapping.key,
          symbol: rashiMapping.symbol,
          moonSign: chart.moonSign,
          ascendant: chart.ascendant,
          rulingPlanet: rashiMapping.rulingPlanet,
          suggestedGemstoneEn: rashiMapping.gemstoneEn,
          suggestedGemstoneMr: rashiMapping.gemstoneMr,
          reason: getLocalizedGemstoneAdviceText({
            lang,
            moonSign: chart.moonSign,
            ascendant: chart.ascendant,
            rulingPlanet: rashiMapping.rulingPlanet,
            gemstoneEn: rashiMapping.gemstoneEn,
            gemstoneMr: rashiMapping.gemstoneMr,
          }),
          matchedProduct: primaryGemProduct,
          disclosure: RASHI_GEMSTONE_DISCLOSURE,
        };

        return { recommendedProducts, kundaliGemstoneAdvice };
      })()),
    };
  }

  /**
   * Mark a recommendation log as SELECTED when customer clicks/explores recommended puja
   */
  async markRecommendationSelected(userId: string, logId: string) {
    const profile = await this.ensureCustomerProfile(userId);
    const log = await this.prisma.horoscopeRecommendationLog.findUnique({
      where: { id: logId },
    });

    if (!log) {
      throw new NotFoundException('Recommendation record not found.');
    }
    if (log.customerProfileId !== profile.id) {
      throw new ForbiddenException('You cannot update another customer recommendation.');
    }

    if (log.status === 'BOOKED') {
      return log;
    }

    return this.prisma.horoscopeRecommendationLog.update({
      where: { id: logId },
      data: {
        status: 'SELECTED',
        selectedAt: log.selectedAt || new Date(),
      },
    });
  }

  async calculateAndSaveKundaliMatching(userId: string, body: any) {
    const profile = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Customer profile not found.');

    const p1Name = String(body?.person1Name || '').trim();
    const p1Date = String(body?.person1BirthDate || '').trim();
    const p1Time = String(body?.person1BirthTime || '').trim();
    const p1Place = String(body?.person1BirthPlace || '').trim();
    const p2Name = String(body?.person2Name || '').trim();
    const p2Date = String(body?.person2BirthDate || '').trim();
    const p2Time = String(body?.person2BirthTime || '').trim();
    const p2Place = String(body?.person2BirthPlace || '').trim();

    if (!p1Name || !p1Date || !p1Time || !p1Place || !p2Name || !p2Date || !p2Time || !p2Place) {
      throw new BadRequestException('All birth details for both persons are required.');
    }

    const c1Coords = resolveBirthCoordinates(p1Place);
    const c2Coords = resolveBirthCoordinates(p2Place);
    const chart1 = calculateVedicKundali({
      birthDate: p1Date,
      birthTime: p1Time,
      latitude: c1Coords.latitude,
      longitude: c1Coords.longitude,
      timezoneOffsetHours: 5.5,
    });
    const chart2 = calculateVedicKundali({
      birthDate: p2Date,
      birthTime: p2Time,
      latitude: c2Coords.latitude,
      longitude: c2Coords.longitude,
      timezoneOffsetHours: 5.5,
    });

    const ashtakoot = calculateAshtakootMilan(chart1, chart2);

    const matchKeywords: string[] = [];
    if (ashtakoot.mangalDosha && !ashtakoot.mangalDosha.compatible) {
      matchKeywords.push('Mangala', 'Navgraha', 'Hanuman');
    }
    if (ashtakoot.totalGuna < 18) {
      matchKeywords.push('Mahamrityunjaya', 'Rudrabhishek', 'Kalsarpa');
    } else {
      matchKeywords.push('Vivaha', 'Satyanarayan', 'Ganpati');
    }
    const recommendedPujas = await this.findDynamicPujasByKeywords(matchKeywords, [], 3);

    const saved = await this.prisma.kundaliMatchingReport.create({
      data: {
        customerProfileId: profile.id,
        person1Name: p1Name,
        person1BirthDate: new Date(`${p1Date}T00:00:00.000Z`),
        person1BirthTime: p1Time,
        person1BirthPlace: p1Place,
        person2Name: p2Name,
        person2BirthDate: new Date(`${p2Date}T00:00:00.000Z`),
        person2BirthTime: p2Time,
        person2BirthPlace: p2Place,
        person1Chart: chart1 as any,
        person2Chart: chart2 as any,
        totalGuna: ashtakoot.totalGuna,
        maxGuna: ashtakoot.maxGuna,
        ashtakootJson: ashtakoot as any,
        mangalDoshaJson: ashtakoot.mangalDosha as any,
        compatibilitySummary: ashtakoot.compatibilitySummary,
      },
    });

    return { ...saved, person1Chart: chart1, person2Chart: chart2, ashtakoot, recommendedPujas };
  }

  async getKundaliMatchingHistory(userId: string) {
    const profile = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Customer profile not found.');
    return this.prisma.kundaliMatchingReport.findMany({
      where: { customerProfileId: profile.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }

  async deleteKundaliMatchingReport(userId: string, reportId: string) {
    const profile = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Customer profile not found.');
    const existing = await this.prisma.kundaliMatchingReport.findFirst({
      where: { id: reportId, customerProfileId: profile.id },
    });
    if (!existing) throw new NotFoundException('Matching report not found.');
    await this.prisma.kundaliMatchingReport.delete({ where: { id: reportId } });
    return { deleted: true, id: reportId };
  }

  async analyzeAndSavePalmReading(userId: string, body: any) {
    const profile = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Customer profile not found.');

    const fullName = String(body?.fullName || '').trim();
    const birthDate = String(body?.birthDate || '').trim();
    const language = String(body?.language || profile.preferredLanguage || 'en').trim();
    const leftImageBase64 = String(body?.leftImageBase64 || '').trim();
    const rightImageBase64 = String(body?.rightImageBase64 || '').trim();

    if (!fullName || !birthDate || !leftImageBase64 || !rightImageBase64) {
      throw new BadRequestException('Full name, birth date, and both Left & Right palm photos are required.');
    }

    const analysis = analyzePalmImages(leftImageBase64, rightImageBase64, language);
    if (analysis.qualityStatus === 'INSUFFICIENT_QUALITY') {
      return analysis;
    }

    const saved = await this.prisma.palmReadingReport.create({
      data: {
        customerProfileId: profile.id,
        fullName,
        birthDate: new Date(`${birthDate}T00:00:00.000Z`),
        language,
        leftImageMeta: analysis.leftImageMeta as any,
        rightImageMeta: analysis.rightImageMeta as any,
        extractedFeatures: analysis.extractedFeatures as any,
        insightsJson: analysis.insights as any,
        qualityStatus: analysis.qualityStatus,
      },
    });

    const palmKeywords = ['Ganpati', 'Lakshmi', 'Mahamrityunjaya', 'Navgraha', 'Datta'];
    const insightsText = JSON.stringify(analysis.insights || {}).toLowerCase();
    const targetedKeywords: string[] = [];
    if (insightsText.includes('career') || insightsText.includes('sun')) targetedKeywords.push('Surya', 'Ganpati');
    if (insightsText.includes('health') || insightsText.includes('life')) targetedKeywords.push('Mahamrityunjaya', 'Rudrabhishek');
    if (insightsText.includes('wealth') || insightsText.includes('mercury')) targetedKeywords.push('Lakshmi', 'Satyanarayan');
    if (insightsText.includes('saturn') || insightsText.includes('fate')) targetedKeywords.push('Navgraha', 'Datta');
    const recommendedPujas = await this.findDynamicPujasByKeywords(
      targetedKeywords.length ? targetedKeywords : palmKeywords,
      [],
      3,
    );

    return {
      id: saved.id,
      ...analysis,
      recommendedPujas,
      createdAt: saved.createdAt,
    };
  }

  async getPalmReadingHistory(userId: string) {
    const profile = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Customer profile not found.');
    return this.prisma.palmReadingReport.findMany({
      where: { customerProfileId: profile.id },
      orderBy: { createdAt: 'desc' },
      take: 15,
    });
  }

  async dispatchDailyHoroscopeSmsForCustomer(userId: string) {
    const profile = await this.prisma.customerProfile.findUnique({
      where: { userId },
      include: { user: true, kundali: true },
    });
    if (!profile) throw new NotFoundException('Customer profile not found.');
    if (!profile.dailyHoroscopeSmsEnabled) {
      return { status: 'OPTED_OUT', message: 'Daily horoscope SMS consent is disabled for this customer.' };
    }
    const phone = profile.user?.phoneNumber;
    if (!phone) {
      return { status: 'NO_VERIFIED_PHONE', message: 'No verified mobile number found for this customer.' };
    }
    if (!profile.kundali?.moonSign || !profile.kundali?.birthDate) {
      return { status: 'NO_KUNDALI', message: 'Birth details are required before sending personalized daily horoscope.' };
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const todayDate = new Date(`${todayStr}T00:00:00.000Z`);
    const existing = await this.prisma.dailyHoroscopeSmsLog.findUnique({
      where: { customerProfileId_horoscopeDate: { customerProfileId: profile.id, horoscopeDate: todayDate } },
    });
    if (existing) return existing;

    const kundaliChart = calculateVedicKundali({
      birthDate: profile.kundali.birthDate.toISOString().slice(0, 10),
      birthTime: profile.kundali.birthTime || '06:00',
      latitude: Number(profile.kundali.birthLatitude || 18.5204),
      longitude: Number(profile.kundali.birthLongitude || 73.8567),
      timezoneOffsetHours: 5.5,
    });
    const horoscope = generatePersonalizedDailyHoroscope(kundaliChart);
    const msgText = `Namaste ${profile.firstName}, Today's DevSutra Horoscope (${profile.kundali.moonSign}): ${horoscope.headline}. ${((horoscope as any).overallSummary || '').slice(0, 110)}`;

    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_DAILY_HOROSCOPE_TEMPLATE_ID;
    let providerStatus = 'PENDING_DLT_CONFIG';
    let providerResponse: any = { reason: 'MSG91_AUTH_KEY or MSG91_DAILY_HOROSCOPE_TEMPLATE_ID not configured' };

    if (authKey && templateId) {
      try {
        const res = await fetch('https://control.msg91.com/api/v5/flow/', {
          method: 'POST',
          headers: { authkey: authKey, 'content-type': 'application/json' },
          body: JSON.stringify({
            template_id: templateId,
            short_url: '0',
            recipients: [{ mobiles: phone.replace(/[^0-9]/g, ''), name: profile.firstName, rashi: profile.kundali.moonSign, summary: horoscope.headline }],
          }),
        });
        providerResponse = await res.json().catch(() => ({ status: res.status }));
        providerStatus = res.ok ? 'SENT' : 'FAILED';
      } catch (err: any) {
        providerStatus = 'FAILED';
        providerResponse = { error: err?.message || 'Network error' };
      }
    }

    return this.prisma.dailyHoroscopeSmsLog.create({
      data: {
        customerProfileId: profile.id,
        phoneNumber: phone,
        horoscopeDate: todayDate,
        rashi: profile.kundali.moonSign,
        messageText: msgText,
        provider: 'MSG91',
        providerStatus,
        providerResponse,
      },
    });
  }

  async getDailySmsLogs(userId: string) {
    const profile = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Customer profile not found.');
    return this.prisma.dailyHoroscopeSmsLog.findMany({
      where: { customerProfileId: profile.id },
      orderBy: { sentAt: 'desc' },
      take: 30,
    });
  }
}
