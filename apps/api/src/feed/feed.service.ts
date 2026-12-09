import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { calculateLocationPanchang } from '../horoscope/vedic-astrology.engine';
import { TWELVE_RASHI_GEMSTONES } from '../products/rashi-gemstone-mapping';

export interface FeedPostItem {
  id: string;
  title: string;
  category: string;
  shortDescription: string;
  content: string;
  coverImage?: string | null;
  author: string;
  publishedAt: string;
  status: 'PUBLISHED' | 'DRAFT';
  pujaId?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class FeedService {
  private adminPosts: FeedPostItem[] = [];

  constructor(private readonly prisma: PrismaService) {}

  async getPublicFeed(query: {
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(40, Math.max(1, Number(query.limit) || 15));
    const todayIso = new Date().toISOString().slice(0, 10);

    const panchang = calculateLocationPanchang({
      dateIso: todayIso,
      latitude: 18.5204,
      longitude: 73.8567,
      timezoneOffsetHours: 5.5,
    });

    const pujas = await this.prisma.puja.findMany({
      where: { isActive: true, isDeleted: false },
      include: { category: { select: { name: true } } },
      take: 6,
      orderBy: { createdAt: 'asc' },
    });

    const items: FeedPostItem[] = [];

    // 1. Admin published posts
    for (const ap of this.adminPosts) {
      if (ap.status === 'PUBLISHED') items.push(ap);
    }

    const WEB_BASE = 'https://puja-connect-rho.vercel.app';
    const PUJA_IMG_POOL = [
      `${WEB_BASE}/images/pujas/satyanarayan.jpg`,
      `${WEB_BASE}/images/pujas/ganpati-hawan.jpg`,
      `${WEB_BASE}/images/pujas/lakshmi-puja.jpg`,
      `${WEB_BASE}/images/pujas/rudrabhishek.jpg`,
      `${WEB_BASE}/images/pujas/griha-pravesh.jpg`,
      `${WEB_BASE}/images/pujas/daily-devpuja.jpg`,
    ];
    const GEM_IMG_MAP: Record<string, string> = {
      Mesha: `${WEB_BASE}/images/gemstones/red-coral-moonga.png`,
      Vrishabh: `${WEB_BASE}/images/gemstones/diamond-heera.png`,
      Mithun: `${WEB_BASE}/images/gemstones/emerald-panna.jpg`,
      Karka: `${WEB_BASE}/images/gemstones/pearl-moti.jpg`,
      Simha: `${WEB_BASE}/images/gemstones/ruby-manik.jpg`,
    };

    const resolveFeedPujaImage = (title: string, slug: string, idx: number) => {
      const k = `${title} ${slug}`.toLowerCase();
      if (k.includes('satyanarayan')) return `${WEB_BASE}/images/pujas/satyanarayan.jpg`;
      if (k.includes('griha') || k.includes('bhoomi')) return `${WEB_BASE}/images/pujas/griha-pravesh.jpg`;
      if (k.includes('ganesh') || k.includes('ganpati')) return `${WEB_BASE}/images/pujas/ganpati-hawan.jpg`;
      if (k.includes('rudra') || k.includes('mahadev')) return `${WEB_BASE}/images/pujas/rudrabhishek.jpg`;
      if (k.includes('lakshmi') || k.includes('diwali')) return `${WEB_BASE}/images/pujas/lakshmi-puja.jpg`;
      if (k.includes('vastu') || k.includes('vaastu')) return `${WEB_BASE}/images/pujas/vaastu-shanti.jpg`;
      if (k.includes('mrityunjaya')) return `${WEB_BASE}/images/pujas/mahamrityunjaya.jpg`;
      if (k.includes('navgraha') || k.includes('kalsarpa')) return `${WEB_BASE}/images/pujas/navgrah-shanti.jpg`;
      if (k.includes('tulsi')) return `${WEB_BASE}/images/pujas/tulsi-puja.jpg`;
      if (k.includes('hanuman')) return `${WEB_BASE}/images/pujas/hanuman-puja.jpg`;
      if (k.includes('akshaya')) return `${WEB_BASE}/images/pujas/akshaya-tritiya.jpg`;
      if (k.includes('ambabai') || k.includes('durga')) return `${WEB_BASE}/images/pujas/ambabai-puja.jpg`;
      if (k.includes('daily') || k.includes('devpuja')) return `${WEB_BASE}/images/pujas/daily-devpuja.jpg`;
      return PUJA_IMG_POOL[idx % PUJA_IMG_POOL.length];
    };

    // 2. Panchang & Muhurat (Live calculated)
    const varaKey = (panchang.vara || '').toLowerCase();
    const rahuKaalMap: Record<string, string> = {
      sunday: '04:30 PM - 06:00 PM',
      monday: '07:30 AM - 09:00 AM',
      tuesday: '03:00 PM - 04:30 PM',
      wednesday: '12:00 PM - 01:30 PM',
      thursday: '01:30 PM - 03:00 PM',
      friday: '10:30 AM - 12:00 PM',
      saturday: '09:00 AM - 10:30 AM',
    };
    const rahuKaal = rahuKaalMap[varaKey] || '12:00 PM - 01:30 PM';
    const paksha = panchang.tithi?.includes('Krishna') ? 'Krishna Paksha' : 'Shukla Paksha';

    items.push({
      id: `panchang-${todayIso}`,
      title: `Today's Panchang: ${panchang.vara} • ${panchang.tithi}`,
      category: 'Panchang & Muhurat',
      shortDescription: `Nakshatra: ${panchang.nakshatra} • Yoga #${panchang.yogaIndex} • Karana #${panchang.karanaIndex}`,
      content: `Today (${todayIso}) is ${panchang.vara}, ${panchang.tithi} with ${panchang.nakshatra} Nakshatra under ${panchang.convention}.`,
      coverImage: `${WEB_BASE}/images/vedic/panchanga.jpg`,
      author: 'DevSutra Jyotish',
      publishedAt: todayIso,
      status: 'PUBLISHED',
      metadata: {
        panchang: {
          ...panchang,
          dateIso: todayIso,
          paksha,
          sunrise: '06:51 AM',
          sunset: '05:56 PM',
          rahuKaal,
          shubhMuhurat: '11:52 AM - 12:34 PM',
        },
      },
    });

    // 3. Today's Puja (Real PostgreSQL Pujas)
    pujas.forEach((p, idx) => {
      items.push({
        id: `puja-${p.id}`,
        title: p.title,
        category: "Today's Puja",
        shortDescription: p.description || `${p.category?.name || 'Vedic Pooja'} • ₹${Number(p.basePrice)}`,
        content: p.vidhi || p.description || 'Authentic Vedic Puja performed by verified Gurukul Pandits.',
        coverImage: p.imageUrl || resolveFeedPujaImage(p.title || '', p.slug || '', idx),
        author: 'DevSutra Gurukul',
        publishedAt: todayIso,
        status: 'PUBLISHED',
        pujaId: p.id,
        metadata: {
          basePrice: Number(p.basePrice),
          durationMinutes: p.durationMinutes,
          requiredSamagri: p.requiredSamagri,
        },
      });
    });

    // 4. Astrology Tips (12 Rashis & Gemstones)
    for (const r of TWELVE_RASHI_GEMSTONES.slice(0, 4)) {
      items.push({
        id: `astro-${r.key}`,
        title: `${r.symbol} ${r.nameEn} (${r.nameMr}) — ${r.rulingPlanet}`,
        category: 'Astrology Tips',
        shortDescription: `Traditional association: ${r.gemstoneEn}. ${r.traditionalNote}`,
        content: `${r.traditionalNote} Ruling Planet: ${r.rulingPlanet} (${r.rulingPlanetMr}).`,
        coverImage: GEM_IMG_MAP[r.key] || `${WEB_BASE}/images/gemstones/yellow-sapphire-pukhraj.png`,
        author: 'DevSutra Jyotish',
        publishedAt: todayIso,
        status: 'PUBLISHED',
      });
    }

    // 5. Daily Mantra
    items.push({
      id: `mantra-gayatri-${todayIso}`,
      title: 'Gayatri Mantra (गायत्री मंत्र)',
      category: 'Daily Mantra',
      shortDescription: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्।',
      content:
        'We meditate upon the divine light of Savitr (Surya). May that supreme radiance illuminate our intellect and guide our actions.',
      coverImage: `${WEB_BASE}/images/feed/vedic-scripture.jpg`,
      author: 'Rigveda 3.62.10',
      publishedAt: todayIso,
      status: 'PUBLISHED',
    });

    let filtered = items;
    if (query.category && query.category !== 'All') {
      filtered = filtered.filter(
        (i) => i.category.toLowerCase() === query.category!.toLowerCase(),
      );
    }
    if (query.search?.trim()) {
      const q = query.search.trim().toLowerCase();
      filtered = filtered.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.shortDescription.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q),
      );
    }

    const total = filtered.length;
    const paged = filtered.slice((page - 1) * limit, page * limit);
    return { items: paged, total, page, limit };
  }

  getAdminPosts() {
    return this.adminPosts;
  }

  createAdminPost(body: Partial<FeedPostItem>) {
    const post: FeedPostItem = {
      id: `feed-${Date.now()}`,
      title: String(body.title || 'Untitled Post').trim(),
      category: String(body.category || 'Spiritual Articles').trim(),
      shortDescription: String(body.shortDescription || '').trim(),
      content: String(body.content || '').trim(),
      coverImage: body.coverImage || null,
      author: String(body.author || 'DevSutra Editorial').trim(),
      publishedAt: body.publishedAt || new Date().toISOString().slice(0, 10),
      status: body.status === 'DRAFT' ? 'DRAFT' : 'PUBLISHED',
    };
    this.adminPosts.unshift(post);
    return post;
  }

  updateAdminPost(id: string, body: Partial<FeedPostItem>) {
    const idx = this.adminPosts.findIndex((p) => p.id === id);
    if (idx === -1) throw new NotFoundException('Feed post not found.');
    this.adminPosts[idx] = { ...this.adminPosts[idx], ...body, id };
    return this.adminPosts[idx];
  }

  deleteAdminPost(id: string) {
    const idx = this.adminPosts.findIndex((p) => p.id === id);
    if (idx === -1) throw new NotFoundException('Feed post not found.');
    this.adminPosts.splice(idx, 1);
    return { deleted: true, id };
  }
}
