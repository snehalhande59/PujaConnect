import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { BookingStatus, DayOfWeek, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface MuhuratSlotDef {
  slotId: string;
  time: string; // e.g. "09:00 AM"
  time24: string; // e.g. "09:00"
  label: string;
  description: string;
}

export const STANDARD_MUHURAT_SLOTS: MuhuratSlotDef[] = [
  {
    slotId: 'BRAHMA',
    time: '06:30 AM',
    time24: '06:30',
    label: '06:30 AM (Brahma Muhurat)',
    description: '06:00 AM - 07:30 AM • Morning Sankalp & Havan',
  },
  {
    slotId: 'SHUBH_AM',
    time: '08:30 AM',
    time24: '08:30',
    label: '08:30 AM (Shubh Choghadiya)',
    description: '08:00 AM - 09:30 AM • Satyanarayan & Griha Pravesh',
  },
  {
    slotId: 'AMRIT',
    time: '10:00 AM',
    time24: '10:00',
    label: '10:00 AM (Amrit Choghadiya)',
    description: '09:30 AM - 11:00 AM • Shanti, Vastu & Sanskar',
  },
  {
    slotId: 'ABHIJIT',
    time: '11:45 AM',
    time24: '11:45',
    label: '11:45 AM (Abhijit Muhurat)',
    description: '11:45 AM - 12:35 PM • Peak Auspicious Window',
  },
  {
    slotId: 'LABH',
    time: '02:30 PM',
    time24: '14:30',
    label: '02:30 PM (Labh Choghadiya)',
    description: '02:00 PM - 03:30 PM • Office, Shop & Lakshmi Puja',
  },
  {
    slotId: 'GODHULI',
    time: '05:30 PM',
    time24: '17:30',
    label: '05:30 PM (Sandhya Godhuli)',
    description: '05:30 PM - 07:00 PM • Evening Puja & Katha',
  },
  {
    slotId: 'PRADOSH',
    time: '07:15 PM',
    time24: '19:15',
    label: '07:15 PM (Pradosh Kaal)',
    description: '07:15 PM - 08:45 PM • Shiva Rudrabhishek & Jaap',
  },
];

const JS_DAY_TO_PRISMA: DayOfWeek[] = [
  DayOfWeek.SUNDAY,
  DayOfWeek.MONDAY,
  DayOfWeek.TUESDAY,
  DayOfWeek.WEDNESDAY,
  DayOfWeek.THURSDAY,
  DayOfWeek.FRIDAY,
  DayOfWeek.SATURDAY,
];

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Parse "YYYY-MM-DD" into UTC Date at 00:00:00
   */
  parseDateOnly(dateStr: string): Date {
    const clean = (dateStr || '').trim().split('T')[0];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
      throw new BadRequestException('Date must be in YYYY-MM-DD format.');
    }
    const dt = new Date(`${clean}T00:00:00.000Z`);
    if (isNaN(dt.getTime())) {
      throw new BadRequestException('Invalid calendar date.');
    }
    return dt;
  }

  /**
   * Normalize various time slot strings ("08:30 AM (Shubh Choghadiya)" -> "08:30")
   */
  extractTime24(slotText: string): string | null {
    if (!slotText) return null;
    const trimmed = slotText.trim();
    const ampmMatch = trimmed.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (ampmMatch) {
      let hh = parseInt(ampmMatch[1], 10);
      const mm = ampmMatch[2];
      const mer = ampmMatch[3].toUpperCase();
      if (mer === 'PM' && hh < 12) hh += 12;
      if (mer === 'AM' && hh === 12) hh = 0;
      return `${String(hh).padStart(2, '0')}:${mm}`;
    }
    const h24Match = trimmed.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (h24Match) {
      return `${String(parseInt(h24Match[1], 10)).padStart(2, '0')}:${h24Match[2]}`;
    }
    return null;
  }

  private isTimeWithinRange(time24: string, startTime: string, endTime: string): boolean {
    return time24 >= startTime && time24 <= endTime;
  }

  private slotsMatch(bookedSlot: string, candidateSlot: MuhuratSlotDef | string): boolean {
    const a = (bookedSlot || '').trim().toLowerCase();
    const b =
      typeof candidateSlot === 'string'
        ? candidateSlot.trim().toLowerCase()
        : candidateSlot.label.trim().toLowerCase();
    if (a === b) return true;
    const tA = this.extractTime24(a);
    const tB =
      typeof candidateSlot === 'string' ? this.extractTime24(b) : candidateSlot.time24;
    if (tA && tB && tA === tB) return true;
    return false;
  }

  /**
   * Get real availability for a Pandit on a given date using Booking records & Availability blocks
   */
  async getPanditAvailabilityForDate(panditId: string, dateStr: string) {
    const targetDate = this.parseDateOnly(dateStr);
    const dayOfWeek = JS_DAY_TO_PRISMA[targetDate.getUTCDay()];

    const pandit = await this.prisma.panditProfile.findUnique({
      where: { id: panditId },
      include: {
        user: { select: { isActive: true, isDeleted: true } },
      },
    });

    if (!pandit || pandit.user?.isDeleted) {
      throw new NotFoundException('Pandit profile not found.');
    }

    const isPanditActive =
      pandit.verificationStatus === VerificationStatus.VERIFIED &&
      pandit.isAvailable &&
      Boolean(pandit.user?.isActive);

    const [availabilityRows, activeBookings] = await Promise.all([
      this.prisma.availability.findMany({
        where: {
          panditProfileId: panditId,
          OR: [
            { specificDate: targetDate },
            { isRecurring: true, dayOfWeek },
          ],
        },
        orderBy: { startTime: 'asc' },
      }),
      this.prisma.booking.findMany({
        where: {
          panditProfileId: panditId,
          pujaDate: targetDate,
          status: {
            in: [
              BookingStatus.PENDING,
              BookingStatus.ACCEPTED,
              BookingStatus.CONFIRMED,
              BookingStatus.IN_PROGRESS,
            ],
          },
        },
        select: {
          id: true,
          bookingNumber: true,
          pujaTimeSlot: true,
          status: true,
        },
      }),
    ]);

    const blockedWindows = availabilityRows.filter((r) => r.isBooked);
    const openWindows = availabilityRows.filter((r) => !r.isBooked);

    const slots = STANDARD_MUHURAT_SLOTS.map((slot) => {
      if (!isPanditActive) {
        return {
          ...slot,
          available: false,
          reason: 'Pandit is currently inactive or unavailable',
        };
      }

      const conflictingBooking = activeBookings.find((b) =>
        this.slotsMatch(b.pujaTimeSlot, slot),
      );
      if (conflictingBooking) {
        return {
          ...slot,
          available: false,
          reason: `Booked (#${conflictingBooking.bookingNumber})`,
        };
      }

      const blockedBySchedule = blockedWindows.some((w) =>
        this.isTimeWithinRange(slot.time24, w.startTime, w.endTime),
      );
      if (blockedBySchedule) {
        return {
          ...slot,
          available: false,
          reason: 'Marked unavailable by Pandit / Admin',
        };
      }

      if (openWindows.length > 0) {
        const insideOpenWindow = openWindows.some((w) =>
          this.isTimeWithinRange(slot.time24, w.startTime, w.endTime),
        );
        if (!insideOpenWindow) {
          return {
            ...slot,
            available: false,
            reason: 'Outside Pandit scheduled hours',
          };
        }
      }

      return {
        ...slot,
        available: true,
        reason: null,
      };
    });

    return {
      panditId: pandit.id,
      panditName: pandit.fullName,
      date: targetDate.toISOString().split('T')[0],
      dayOfWeek,
      isPanditActive,
      availableCount: slots.filter((s) => s.available).length,
      bookedCount: slots.filter((s) => !s.available).length,
      slots,
      bookedSlots: activeBookings.map((b) => ({
        bookingNumber: b.bookingNumber,
        timeSlot: b.pujaTimeSlot,
        status: b.status,
      })),
      scheduleRules: availabilityRows,
    };
  }

  /**
   * Transactional verification of Pandit availability right before confirming/creating booking
   */
  async assertSlotAvailable(
    tx: any,
    panditId: string,
    targetDate: Date,
    timeSlot: string,
  ): Promise<void> {
    const pandit = await tx.panditProfile.findUnique({
      where: { id: panditId },
      include: { user: { select: { isActive: true, isDeleted: true } } },
    });

    if (
      !pandit ||
      pandit.verificationStatus !== VerificationStatus.VERIFIED ||
      !pandit.isAvailable ||
      !pandit.user?.isActive ||
      pandit.user?.isDeleted
    ) {
      throw new BadRequestException(
        'Selected Pandit is not verified or not active for bookings.',
      );
    }

    const existingBookings = await tx.booking.findMany({
      where: {
        panditProfileId: panditId,
        pujaDate: targetDate,
        status: {
          in: [
            BookingStatus.PENDING,
            BookingStatus.ACCEPTED,
            BookingStatus.CONFIRMED,
            BookingStatus.IN_PROGRESS,
          ],
        },
      },
      select: { id: true, bookingNumber: true, pujaTimeSlot: true },
    });

    const conflict = existingBookings.find((b: any) =>
      this.slotsMatch(b.pujaTimeSlot, timeSlot),
    );
    if (conflict) {
      throw new ConflictException(
        `${pandit.fullName} is already booked for ${timeSlot} on ${targetDate.toISOString().split('T')[0]} (Ref #${conflict.bookingNumber}). Please choose another slot or Pandit.`,
      );
    }

    const dayOfWeek = JS_DAY_TO_PRISMA[targetDate.getUTCDay()];
    const rules = await tx.availability.findMany({
      where: {
        panditProfileId: panditId,
        OR: [{ specificDate: targetDate }, { isRecurring: true, dayOfWeek }],
      },
    });

    const time24 = this.extractTime24(timeSlot);
    if (time24 && rules.length > 0) {
      const blocked = rules.some(
        (r: any) => r.isBooked && this.isTimeWithinRange(time24, r.startTime, r.endTime),
      );
      if (blocked) {
        throw new ConflictException(
          `${pandit.fullName} is marked unavailable during ${timeSlot} on ${targetDate.toISOString().split('T')[0]}.`,
        );
      }

      const openRules = rules.filter((r: any) => !r.isBooked);
      if (openRules.length > 0) {
        const inside = openRules.some((r: any) =>
          this.isTimeWithinRange(time24, r.startTime, r.endTime),
        );
        if (!inside) {
          throw new ConflictException(
            `${timeSlot} falls outside ${pandit.fullName}'s scheduled hours on ${targetDate.toISOString().split('T')[0]}.`,
          );
        }
      }
    }
  }

  /**
   * List availability blocks for a Pandit (used by Pandit portal & Admin)
   */
  async getPanditSchedule(panditProfileId: string) {
    return this.prisma.availability.findMany({
      where: { panditProfileId },
      orderBy: [{ isRecurring: 'desc' }, { specificDate: 'asc' }, { startTime: 'asc' }],
    });
  }

  /**
   * Add or block a schedule slot for a Pandit
   */
  async upsertScheduleSlot(
    panditProfileId: string,
    data: {
      specificDate?: string;
      dayOfWeek?: DayOfWeek;
      startTime: string;
      endTime: string;
      isBooked?: boolean;
      isRecurring?: boolean;
    },
  ) {
    if (!/^\d{2}:\d{2}$/.test(data.startTime) || !/^\d{2}:\d{2}$/.test(data.endTime)) {
      throw new BadRequestException('startTime and endTime must use HH:mm format.');
    }

    const specificDate = data.specificDate ? this.parseDateOnly(data.specificDate) : null;
    if (!specificDate && !data.dayOfWeek) {
      throw new BadRequestException('Either specificDate or dayOfWeek is required.');
    }

    return this.prisma.availability.create({
      data: {
        panditProfileId,
        specificDate,
        dayOfWeek: data.dayOfWeek || null,
        startTime: data.startTime,
        endTime: data.endTime,
        isBooked: Boolean(data.isBooked),
        isRecurring: Boolean(data.isRecurring && data.dayOfWeek),
      },
    });
  }

  async deleteScheduleSlot(slotId: string, panditProfileId?: string) {
    const existing = await this.prisma.availability.findUnique({ where: { id: slotId } });
    if (!existing) throw new NotFoundException('Availability slot not found.');
    if (panditProfileId && existing.panditProfileId !== panditProfileId) {
      throw new BadRequestException('You cannot modify another Pandit schedule.');
    }
    await this.prisma.availability.delete({ where: { id: slotId } });
    return { success: true };
  }
}
