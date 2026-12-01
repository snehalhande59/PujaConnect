import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    let profile = await this.prisma.customerProfile.findUnique({
      where: { userId },
      include: {
        user: { select: { email: true, phoneNumber: true, createdAt: true } },
        addresses: { orderBy: { isDefault: 'desc' } },
        kundali: true,
      },
    });

    if (!profile) {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      profile = await this.prisma.customerProfile.create({
        data: {
          userId,
          firstName: user?.email.split('@')[0] || 'Devotee',
          lastName: '',
        },
        include: {
          user: { select: { email: true, phoneNumber: true, createdAt: true } },
          addresses: { orderBy: { isDefault: 'desc' } },
          kundali: true,
        },
      });
    } else if (
      (!profile.firstName || profile.firstName.trim().toLowerCase() === 'devotee') &&
      profile.addresses?.[0]?.fullName?.trim()
    ) {
      const addrName = profile.addresses[0].fullName.trim();
      if (addrName.toLowerCase() !== 'devotee' && addrName.toLowerCase() !== 'sacred devotee') {
        const parts = addrName.split(/\s+/);
        profile = await this.prisma.customerProfile.update({
          where: { id: profile.id },
          data: {
            firstName: parts[0],
            lastName: parts.slice(1).join(' '),
          },
          include: {
            user: { select: { email: true, phoneNumber: true, createdAt: true } },
            addresses: { orderBy: { isDefault: 'desc' } },
            kundali: true,
          },
        });
      }
    }

    return profile;
  }

  async updateProfile(
    userId: string,
    data: { firstName?: string; lastName?: string; fullName?: string; city?: string; state?: string },
  ) {
    const profile = await this.getProfile(userId);
    let nextFirst = data.firstName !== undefined ? data.firstName.trim() : profile.firstName;
    let nextLast = data.lastName !== undefined ? data.lastName.trim() : profile.lastName;

    if (data.fullName !== undefined && data.fullName.trim()) {
      const parts = data.fullName.trim().split(/\s+/);
      nextFirst = parts[0] || nextFirst;
      nextLast = parts.slice(1).join(' ');
    }

    return this.prisma.customerProfile.update({
      where: { id: profile.id },
      data: {
        firstName: nextFirst || profile.firstName,
        lastName: nextLast ?? profile.lastName,
        city: data.city !== undefined ? (data.city.trim() || null) : profile.city,
        state: data.state !== undefined ? (data.state.trim() || null) : profile.state,
      },
      include: {
        user: { select: { email: true, phoneNumber: true, createdAt: true } },
        addresses: { orderBy: { isDefault: 'desc' } },
        kundali: true,
      },
    });
  }

  async getAddresses(userId: string) {
    const profile = await this.getProfile(userId);
    return this.prisma.address.findMany({
      where: { customerProfileId: profile.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addAddress(userId: string, data: {
    fullName: string;
    phoneNumber: string;
    addressLine1: string;
    addressLine2?: string;
    landmark?: string;
    city: string;
    state: string;
    pincode: string;
    isDefault?: boolean;
  }) {
    const profile = await this.getProfile(userId);

    if (data.isDefault) {
      await this.prisma.address.updateMany({
        where: { customerProfileId: profile.id },
        data: { isDefault: false },
      });
    }

    return this.prisma.address.create({
      data: {
        customerProfileId: profile.id,
        fullName: data.fullName.trim(),
        phoneNumber: data.phoneNumber.trim(),
        addressLine1: data.addressLine1.trim(),
        addressLine2: data.addressLine2?.trim() || null,
        landmark: data.landmark?.trim() || null,
        city: data.city.trim(),
        state: data.state.trim(),
        pincode: data.pincode.trim(),
        isDefault: Boolean(data.isDefault),
      },
    });
  }

  async deleteAddress(userId: string, addressId: string) {
    const profile = await this.getProfile(userId);
    const address = await this.prisma.address.findUnique({ where: { id: addressId } });
    if (!address || address.customerProfileId !== profile.id) {
      throw new NotFoundException('Address not found.');
    }

    await this.prisma.address.delete({ where: { id: addressId } });
    return { success: true, message: 'Address deleted.' };
  }
}
