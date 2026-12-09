import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  private async getCustomerProfile(userId: string) {
    const profile = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!profile) throw new NotFoundException('Customer profile not found.');
    return profile;
  }

  async getSummary(userId: string) {
    const profile = await this.getCustomerProfile(userId);

    const [bookings, orders, refunds] = await Promise.all([
      this.prisma.booking.findMany({
        where: { customerProfileId: profile.id },
        select: {
          id: true,
          totalAmount: true,
          status: true,
        },
      }),
      this.prisma.order.findMany({
        where: { customerProfileId: profile.id },
        select: { id: true, totalAmount: true, paymentStatus: true },
      }),
      this.prisma.refund.findMany({
        where: {
          payment: { booking: { customerProfileId: profile.id } },
        },
        select: { id: true, amount: true, status: true },
      }),
    ]);

    const paidBookings = bookings.filter((b) =>
      ['CONFIRMED', 'COMPLETED'].includes(String(b.status || '').toUpperCase()),
    );
    const paidOrders = orders.filter((o) => String(o.paymentStatus).toUpperCase() === 'PAID');
    const completedRefunds = refunds.filter((r) =>
      ['COMPLETED', 'PROCESSED', 'SUCCESSFUL'].includes(String(r.status).toUpperCase()),
    );

    const totalSpent =
      paidBookings.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0) +
      paidOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    const totalRefundReceived = completedRefunds.reduce(
      (sum, r) => sum + Number(r.amount || 0),
      0,
    );

    const totalTransactions = bookings.length + orders.length + refunds.length;

    return {
      storedValueWalletEnabled: false,
      storedValueNotice:
        'Stored-value wallet / Add Money is disabled until an RBI-compliant wallet provider is configured. Showing verified payment, refund, and reward records.',
      hasData: totalTransactions > 0,
      availableBalance: 0,
      totalMoneyAdded: 0,
      totalAmountSpent: totalSpent,
      totalRefundReceived,
      rewardPoints: 0,
      totalTransactions,
    };
  }

  async getTransactions(
    userId: string,
    query: { search?: string; type?: string; status?: string; page?: number; limit?: number },
  ) {
    const profile = await this.getCustomerProfile(userId);
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));

    const [bookings, orders, refunds] = await Promise.all([
      this.prisma.booking.findMany({
        where: { customerProfileId: profile.id },
        include: {
          puja: { select: { title: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.order.findMany({
        where: { customerProfileId: profile.id },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.refund.findMany({
        where: { payment: { booking: { customerProfileId: profile.id } } },
        include: {
          payment: {
            include: { booking: { select: { bookingNumber: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const txns: any[] = [];

    for (const b of bookings) {
      const pStatus = String(b.status || 'PENDING').toUpperCase();
      txns.push({
        id: b.id,
        transactionId: b.bookingNumber || b.id.slice(0, 12).toUpperCase(),
        date: b.createdAt,
        type: 'Puja Booking Payment',
        title: b.puja?.title || 'Puja Booking',
        amount: Number(b.totalAmount || 0),
        paymentMethod: 'Razorpay / Online',
        referenceId: b.bookingNumber || b.id,
        status:
          pStatus === 'CAPTURED' || pStatus === 'PAID' || pStatus === 'COMPLETED'
            ? 'Successful'
            : pStatus === 'REFUNDED'
            ? 'Refunded'
            : pStatus === 'FAILED'
            ? 'Failed'
            : 'Pending',
      });
    }

    for (const o of orders) {
      const pStatus = String(o.paymentStatus || 'PENDING').toUpperCase();
      txns.push({
        id: o.id,
        transactionId: o.orderNumber || o.id.slice(0, 12).toUpperCase(),
        date: o.createdAt,
        type: 'Spiritual Store Order Payment',
        title: `Store Order #${o.orderNumber || o.id.slice(0, 8)}`,
        amount: Number(o.totalAmount || 0),
        paymentMethod: 'Razorpay / Online',
        referenceId: o.orderNumber || o.id,
        status:
          pStatus === 'PAID'
            ? 'Successful'
            : pStatus === 'REFUNDED'
            ? 'Refunded'
            : pStatus === 'FAILED'
            ? 'Failed'
            : 'Pending',
      });
    }

    for (const r of refunds) {
      const rStatus = String(r.status || 'REQUESTED').toUpperCase();
      const bNum = r.payment?.booking?.bookingNumber || r.paymentId.slice(0, 8);
      txns.push({
        id: r.id,
        transactionId: r.razorpayRefundId || r.id.slice(0, 12).toUpperCase(),
        date: r.createdAt,
        type: 'Refund',
        title: `Refund for #${bNum}`,
        amount: Number(r.amount || 0),
        paymentMethod: 'Razorpay Refund',
        referenceId: bNum,
        status:
          ['COMPLETED', 'PROCESSED', 'SUCCESSFUL'].includes(rStatus)
            ? 'Successful'
            : rStatus === 'FAILED'
            ? 'Failed'
            : 'Pending',
      });
    }

    txns.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    let filtered = txns;
    if (query.type && query.type !== 'All') {
      filtered = filtered.filter((t) => t.type.toLowerCase().includes(query.type!.toLowerCase()));
    }
    if (query.status && query.status !== 'All') {
      filtered = filtered.filter((t) => t.status.toLowerCase() === query.status!.toLowerCase());
    }
    if (query.search?.trim()) {
      const q = query.search.trim().toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.transactionId.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.referenceId.toLowerCase().includes(q),
      );
    }

    const total = filtered.length;
    const items = filtered.slice((page - 1) * limit, page * limit);
    return { items, total, page, limit };
  }

  async getRefunds(userId: string) {
    const profile = await this.getCustomerProfile(userId);
    const refunds = await this.prisma.refund.findMany({
      where: { payment: { booking: { customerProfileId: profile.id } } },
      include: {
        payment: {
          include: { booking: { select: { bookingNumber: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return refunds.map((r) => {
      const bNum = r.payment?.booking?.bookingNumber || r.paymentId;
      return {
        id: r.id,
        refundId: r.razorpayRefundId || r.id.slice(0, 12).toUpperCase(),
        originalTransactionId: bNum,
        reference: bNum,
        amount: Number(r.amount || 0),
        initiatedAt: r.createdAt,
        status: r.status,
        reason: r.reason || null,
      };
    });
  }

  async getRewards(userId: string) {
    await this.getCustomerProfile(userId);
    return {
      availablePoints: 0,
      earnedPoints: 0,
      redeemedPoints: 0,
      expiredPoints: 0,
      history: [],
      offers: [],
    };
  }
}
