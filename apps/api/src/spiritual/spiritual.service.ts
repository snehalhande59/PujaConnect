import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface TempleRecord {
  id: string;
  name: string;
  deity: string;
  city: string;
  state: string;
  address: string;
  description: string;
  darshanTimings: string;
  contactPhone?: string;
  latitude?: number;
  longitude?: number;
  imageUrl?: string;
  published: boolean;
  createdAt: string;
}

export interface FestivalRecord {
  id: string;
  name: string;
  date: string;
  type: 'Festival' | 'Vrat';
  importance: string;
  pujaProcedure: string;
  fastingInfo: string;
  requiredSamagri: string;
  relatedMantra: string;
  imageUrl?: string;
  published: boolean;
}

@Injectable()
export class SpiritualService {
  private temples: TempleRecord[] = [
    {
      id: 'temple-siddhivinayak',
      name: 'Shree Siddhivinayak Ganapati Temple',
      deity: 'Lord Ganesha',
      city: 'Mumbai',
      state: 'Maharashtra',
      address: 'SK Bole Marg, Prabhadevi, Mumbai, Maharashtra 400028',
      description: 'Historic temple dedicated to Lord Shree Ganesha in Prabhadevi, Mumbai.',
      darshanTimings: '05:30 AM - 09:50 PM',
      latitude: 19.0169,
      longitude: 72.8304,
      published: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'temple-mahalaxmi-kolhapur',
      name: 'Shree Mahalaxmi (Ambabai) Temple',
      deity: 'Goddess Mahalaxmi',
      city: 'Kolhapur',
      state: 'Maharashtra',
      address: 'Mahadwar Road, Kolhapur, Maharashtra 416012',
      description: 'One of the Shakti Peethas listed in various Puranas of Hinduism.',
      darshanTimings: '04:30 AM - 10:30 PM',
      latitude: 16.6948,
      longitude: 74.2229,
      published: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'temple-trimbakeshwar',
      name: 'Trimbakeshwar Shiva Temple',
      deity: 'Lord Shiva (Jyotirlinga)',
      city: 'Nashik',
      state: 'Maharashtra',
      address: 'Trimbak, Nashik, Maharashtra 422212',
      description: 'Ancient Hindu temple and one of the twelve Jyotirlingas.',
      darshanTimings: '05:30 AM - 09:00 PM',
      latitude: 19.9322,
      longitude: 73.5307,
      published: true,
      createdAt: new Date().toISOString(),
    },
  ];

  private festivals: FestivalRecord[] = [
    {
      id: 'fest-sankashti',
      name: 'Sankashti Chaturthi',
      date: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      type: 'Vrat',
      importance: 'Auspicious monthly vrat dedicated to Lord Ganesha for removing obstacles.',
      pujaProcedure: 'Morning bath, Sankalpa, Ganesha Puja with Durva grass & Modak, Moonrise Arghya.',
      fastingInfo: 'Daytime fast broken after sighting the Moon in the evening.',
      requiredSamagri: 'Durva grass, Red flowers, Modak, Kumkum, Chandan, Incense',
      relatedMantra: 'ॐ गं गणपतये नमः',
      published: true,
    },
    {
      id: 'fest-ekadashi',
      name: 'Mokshada Ekadashi',
      date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      type: 'Vrat',
      importance: 'Sacred Ekadashi dedicated to Lord Vishnu and Bhagavad Gita Jayanti.',
      pujaProcedure: 'Tulsi Archana, Vishnu Sahasranama, Satyanarayan Katha.',
      fastingInfo: 'Nirjala or Phalahar fast observed until Dwadashi sunrise.',
      requiredSamagri: 'Tulsi leaves, Panchamrit, Yellow flowers, Diya, Ghee',
      relatedMantra: 'ॐ नमो भगवते वासुदेवाय',
      published: true,
    },
  ];

  private chatMessages = new Map<string, Array<{ id: string; senderId: string; message: string; isAdmin: boolean; createdAt: string }>>();

  constructor(private readonly prisma: PrismaService) {}

  async getMySpiritualJourney(userId: string, statusFilter?: string) {
    const [bookings, orders, tickets] = await Promise.all([
      this.prisma.booking.findMany({
        where: { customerProfile: { userId } },
        include: { puja: true, panditProfile: true },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      this.prisma.order.findMany({
        where: { customerProfile: { userId } },
        include: { orderItems: { include: { product: true } } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      this.prisma.supportTicket.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    const timeline: any[] = [];

    for (const b of bookings) {
      const s = String(b.status || '').toUpperCase();
      const categoryStatus =
        s === 'COMPLETED' ? 'Completed' : s === 'CANCELLED' ? 'Cancelled' : 'Upcoming';
      timeline.push({
        id: `booking-${b.id}`,
        referenceId: b.bookingNumber || b.id,
        type: 'Puja Booking',
        title: b.puja?.title || 'Vedic Puja Booking',
        description: `Pandit: ${b.panditProfile?.fullName || 'Assigned Pandit'} • ₹${Number(b.totalAmount || 0)}`,
        date: b.createdAt.toISOString(),
        status: b.status,
        filterGroup: categoryStatus,
        route: 'CustomerBookings',
      });
    }

    for (const o of orders) {
      const s = String(o.status || '').toUpperCase();
      const categoryStatus =
        s === 'DELIVERED' ? 'Completed' : s === 'CANCELLED' ? 'Cancelled' : 'Upcoming';
      const firstItem = o.orderItems?.[0]?.product?.name || 'Spiritual Store Order';
      timeline.push({
        id: `order-${o.id}`,
        referenceId: o.orderNumber || o.id,
        type: 'Store Order',
        title: o.orderItems?.length > 1 ? `${firstItem} + ${o.orderItems.length - 1} more` : firstItem,
        description: `Order #${o.orderNumber} • ₹${Number(o.totalAmount || 0)}`,
        date: o.createdAt.toISOString(),
        status: o.status,
        filterGroup: categoryStatus,
        route: 'OrderHistory',
      });
    }

    for (const t of tickets) {
      const s = String(t.status || '').toUpperCase();
      const categoryStatus = s === 'RESOLVED' || s === 'CLOSED' ? 'Completed' : 'Upcoming';
      timeline.push({
        id: `consult-${t.id}`,
        referenceId: t.id,
        type: t.subject.startsWith('[PANDIT_CHAT:') ? 'Pandit Consultation' : 'Support',
        title: t.subject.replace(/^\[PANDIT_CHAT:[^\]]+\]\s*/, ''),
        description: t.description,
        date: t.createdAt.toISOString(),
        status: t.status,
        filterGroup: categoryStatus,
        route: 'AskPandit',
      });
    }

    timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (statusFilter && statusFilter !== 'All') {
      return {
        items: timeline.filter((i) => i.filterGroup.toLowerCase() === statusFilter.toLowerCase()),
      };
    }
    return { items: timeline };
  }

  async startPanditChat(userId: string, panditId: string, initialMessage: string) {
    const pandit = await this.prisma.panditProfile.findUnique({
      where: { id: panditId },
    });
    if (!pandit) throw new NotFoundException('Pandit not found');

    const ticket = await this.prisma.supportTicket.create({
      data: {
        ticketNumber: `PC-${Date.now()}`,
        userId,
        subject: `[PANDIT_CHAT:${panditId}] Consultation with ${pandit.fullName || 'Pandit'}`,
        description: initialMessage || 'Started Pandit consultation',
        status: 'OPEN',
        priority: 'MEDIUM',
      },
    });
    const firstMsg = {
      id: `msg-${Date.now()}`,
      senderId: userId,
      message: initialMessage || 'Namaste, I would like to consult you.',
      isAdmin: false,
      createdAt: new Date().toISOString(),
    };
    this.chatMessages.set(ticket.id, [firstMsg]);
    return { ...ticket, messages: [firstMsg] };
  }

  async getMyPanditChats(userId: string) {
    const tickets = await this.prisma.supportTicket.findMany({
      where: { userId, subject: { startsWith: '[PANDIT_CHAT:' } },
      orderBy: { updatedAt: 'desc' },
    });
    return tickets.map((t) => ({ ...t, messages: this.chatMessages.get(t.id) || [] }));
  }

  async getChatMessages(userId: string, ticketId: string, isAdmin = false) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });
    if (!ticket) throw new NotFoundException('Conversation not found');
    if (!isAdmin && ticket.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }
    return { ...ticket, messages: this.chatMessages.get(ticket.id) || [] };
  }

  async sendChatMessage(userId: string, ticketId: string, message: string, isAdmin = false) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Conversation not found');
    if (!isAdmin && ticket.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }
    const msg = {
      id: `msg-${Date.now()}`,
      senderId: userId,
      message: isAdmin ? `[Admin Support] ${message}` : message,
      isAdmin,
      createdAt: new Date().toISOString(),
    };
    const existing = this.chatMessages.get(ticketId) || [];
    existing.push(msg);
    this.chatMessages.set(ticketId, existing);
    return msg;
  }

  async getAdminPanditInbox() {
    const tickets = await this.prisma.supportTicket.findMany({
      where: { subject: { startsWith: '[PANDIT_CHAT:' } },
      include: {
        user: { select: { id: true, email: true, phoneNumber: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return tickets.map((t) => ({
      ...t,
      user: t.user ? { ...t.user, name: t.user.phoneNumber || t.user.email || 'Customer' } : null,
      messages: this.chatMessages.get(t.id) || [],
    }));
  }

  async updateInboxStatus(ticketId: string, status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED') {
    return this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status },
    });
  }

  getPublishedTemples(city?: string, search?: string) {
    let list = this.temples.filter((t) => t.published);
    if (city?.trim()) {
      const c = city.trim().toLowerCase();
      list = list.filter((t) => t.city.toLowerCase().includes(c) || t.state.toLowerCase().includes(c));
    }
    if (search?.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.deity.toLowerCase().includes(q) ||
          t.city.toLowerCase().includes(q),
      );
    }
    return { items: list };
  }

  getAllTemplesAdmin() {
    return { items: this.temples };
  }

  createTemple(dto: Partial<TempleRecord>) {
    const record: TempleRecord = {
      id: `temple-${Date.now()}`,
      name: dto.name || 'New Temple',
      deity: dto.deity || 'Deity',
      city: dto.city || 'Pune',
      state: dto.state || 'Maharashtra',
      address: dto.address || '',
      description: dto.description || '',
      darshanTimings: dto.darshanTimings || '06:00 AM - 09:00 PM',
      contactPhone: dto.contactPhone,
      latitude: dto.latitude,
      longitude: dto.longitude,
      imageUrl: dto.imageUrl,
      published: dto.published ?? true,
      createdAt: new Date().toISOString(),
    };
    this.temples.unshift(record);
    return record;
  }

  updateTemple(id: string, dto: Partial<TempleRecord>) {
    const idx = this.temples.findIndex((t) => t.id === id);
    if (idx === -1) throw new NotFoundException('Temple not found');
    this.temples[idx] = { ...this.temples[idx], ...dto };
    return this.temples[idx];
  }

  deleteTemple(id: string) {
    this.temples = this.temples.filter((t) => t.id !== id);
    return { deleted: true };
  }

  getPublishedFestivals(type?: string) {
    let list = this.festivals.filter((f) => f.published);
    if (type && type !== 'All') {
      list = list.filter((f) => f.type.toLowerCase() === type.toLowerCase());
    }
    return { items: list };
  }

  createFestival(dto: Partial<FestivalRecord>) {
    const record: FestivalRecord = {
      id: `fest-${Date.now()}`,
      name: dto.name || 'Festival',
      date: dto.date || new Date().toISOString().slice(0, 10),
      type: dto.type === 'Vrat' ? 'Vrat' : 'Festival',
      importance: dto.importance || '',
      pujaProcedure: dto.pujaProcedure || '',
      fastingInfo: dto.fastingInfo || '',
      requiredSamagri: dto.requiredSamagri || '',
      relatedMantra: dto.relatedMantra || '',
      imageUrl: dto.imageUrl,
      published: dto.published ?? true,
    };
    this.festivals.unshift(record);
    return record;
  }
}
