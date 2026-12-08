import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentOrderDto, CashPaymentDto } from './dto/create-order.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { PaymentMethod, PaymentStatus, BookingStatus, OrderStatus } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Helper to find a booking by UUID or bookingNumber
   */
  private async findBooking(identifier: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identifier);
    const booking = await this.prisma.booking.findFirst({
      where: isUuid ? { id: identifier } : { bookingNumber: identifier },
      include: {
        customerProfile: { include: { user: true } },
        panditProfile: { include: { user: true } },
        puja: true,
        payments: true,
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with identifier '${identifier}' not found.`);
    }

    return booking;
  }

  /**
   * 1. Create Razorpay Payment Order
   */
  async createPaymentOrder(dto: CreatePaymentOrderDto) {
    const booking = await this.findBooking(dto.bookingId);

    // Prevent payment for already completed / cancelled bookings
    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException('Cannot initiate payment for a cancelled booking.');
    }

    // Check if already paid
    const existingSuccessfulPayment = booking.payments.find(
      (p) => p.paymentStatus === PaymentStatus.SUCCESS
    );
    if (existingSuccessfulPayment) {
      throw new ConflictException('This booking has already been paid for.');
    }

    const amountInRupees = dto.amount || Number(booking.totalAmount);
    const amountInPaise = Math.round(amountInRupees * 100);
    const currency = dto.currency || 'INR';

    const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;

    let razorpayOrderId: string;

    if (razorpayKeyId && razorpayKeySecret) {
      try {
        // Real Razorpay API call
        const auth = Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString('base64');
        const res = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${auth}`,
          },
          body: JSON.stringify({
            amount: amountInPaise,
            currency,
            receipt: booking.bookingNumber,
            notes: {
              bookingId: booking.id,
              bookingNumber: booking.bookingNumber,
              customerEmail: booking.customerProfile?.user?.email || 'devotee@devsutra.in',
              pujaTitle: booking.puja?.title || 'Vedic Puja',
            },
          }),
        });

        if (!res.ok) {
          const errData = await res.json();
          this.logger.error(`Razorpay API Error: ${JSON.stringify(errData)}`);
          throw new BadRequestException(errData.error?.description || 'Failed to create Razorpay order');
        }

        const orderData = (await res.json()) as any;
        razorpayOrderId = orderData.id;
      } catch (err) {
        this.logger.warn(`Failed to connect to Razorpay API, falling back to local order ID: ${err.message}`);
        razorpayOrderId = `order_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
      }
    } else {
      // Standard backend generated order ID for test/staging
      razorpayOrderId = `order_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const paymentNumber = `PAY-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    // Store in database
    const payment = await this.prisma.payment.create({
      data: {
        paymentNumber,
        bookingId: booking.id,
        amount: amountInRupees,
        currency,
        paymentMethod: PaymentMethod.RAZORPAY,
        paymentStatus: PaymentStatus.PENDING,
        razorpayOrderId,
        metadata: {
          bookingNumber: booking.bookingNumber,
          gateway: 'RAZORPAY',
        },
      },
    });

    return {
      success: true,
      orderId: razorpayOrderId,
      amount: amountInRupees,
      amountInPaise,
      currency,
      paymentId: payment.id,
      paymentNumber: payment.paymentNumber,
      bookingNumber: booking.bookingNumber,
      keyId: razorpayKeyId || 'rzp_test_placeholder',
      hasConfiguredCredentials: Boolean(razorpayKeyId && razorpayKeySecret),
      customer: {
        name: booking.customerProfile
          ? `${booking.customerProfile.firstName} ${booking.customerProfile.lastName}`.trim()
          : 'Devotee',
        email: booking.customerProfile?.user?.email || 'devotee@devsutra.in',
        phone: booking.customerProfile?.user?.phoneNumber || '9876543210',
      },
    };
  }

  /**
   * 2. Verify Razorpay Payment Signature
   */
  async verifyPayment(dto: VerifyPaymentDto) {
    const booking = await this.findBooking(dto.bookingId);

    // Prevent duplicate processing
    const payment = await this.prisma.payment.findFirst({
      where: {
        bookingId: booking.id,
        OR: [
          { razorpayOrderId: dto.razorpayOrderId },
          { id: dto.bookingId },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });

    if (payment && payment.paymentStatus === PaymentStatus.SUCCESS) {
      return {
        success: true,
        verified: true,
        message: 'Payment already verified and confirmed.',
        bookingNumber: booking.bookingNumber,
        paymentStatus: PaymentStatus.SUCCESS,
        transactionId: payment.razorpayPaymentId || dto.razorpayPaymentId,
      };
    }

    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;

    if (razorpayKeySecret && dto.razorpaySignature) {
      const generatedSignature = crypto
        .createHmac('sha256', razorpayKeySecret)
        .update(`${dto.razorpayOrderId}|${dto.razorpayPaymentId}`)
        .digest('hex');

      if (generatedSignature !== dto.razorpaySignature) {
        if (payment) {
          await this.prisma.payment.update({
            where: { id: payment.id },
            data: {
              paymentStatus: PaymentStatus.FAILED,
              razorpayPaymentId: dto.razorpayPaymentId,
              razorpaySignature: dto.razorpaySignature,
            },
          });
        }
        throw new BadRequestException('Invalid payment signature verification failed.');
      }
    }

    // Update payment record in database
    const paymentNumber = payment?.paymentNumber || `PAY-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    if (payment) {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          paymentStatus: PaymentStatus.SUCCESS,
          razorpayPaymentId: dto.razorpayPaymentId,
          razorpaySignature: dto.razorpaySignature || null,
        },
      });
    } else {
      await this.prisma.payment.create({
        data: {
          paymentNumber,
          bookingId: booking.id,
          amount: booking.totalAmount,
          currency: 'INR',
          paymentMethod: PaymentMethod.RAZORPAY,
          paymentStatus: PaymentStatus.SUCCESS,
          razorpayOrderId: dto.razorpayOrderId,
          razorpayPaymentId: dto.razorpayPaymentId,
          razorpaySignature: dto.razorpaySignature || null,
        },
      });
    }

    // Mark booking as CONFIRMED
    const updatedBooking = await this.prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: BookingStatus.CONFIRMED,
      },
      include: {
        puja: true,
        panditProfile: true,
        customerProfile: true,
        payments: true,
      },
    });

    return {
      success: true,
      verified: true,
      message: 'Payment verified successfully and booking confirmed.',
      bookingId: updatedBooking.id,
      bookingNumber: updatedBooking.bookingNumber,
      paymentStatus: PaymentStatus.SUCCESS,
      transactionId: dto.razorpayPaymentId,
      booking: updatedBooking,
    };
  }

  /**
   * 3. Confirm Cash After Puja Payment Option
   */
  async confirmCashAfterPuja(dto: CashPaymentDto) {
    const booking = await this.findBooking(dto.bookingId);

    const paymentNumber = `PAY-CASH-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    // Create / update payment as PENDING Cash payment
    await this.prisma.payment.create({
      data: {
        paymentNumber,
        bookingId: booking.id,
        amount: booking.totalAmount,
        currency: 'INR',
        paymentMethod: PaymentMethod.CASH,
        paymentStatus: PaymentStatus.PENDING,
        metadata: {
          type: 'CASH_AFTER_PUJA',
          notes: dto.notes || 'Devotee will offer Dakshina in cash directly to Pandit after Puja Vidhi.',
        },
      },
    });

    // Mark booking as CONFIRMED (appointment confirmed, payment collection pending post-ceremony)
    const updatedBooking = await this.prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: BookingStatus.CONFIRMED,
      },
      include: {
        puja: true,
        panditProfile: true,
        customerProfile: true,
        payments: true,
      },
    });

    return {
      success: true,
      bookingId: updatedBooking.id,
      bookingNumber: updatedBooking.bookingNumber,
      paymentStatus: PaymentStatus.PENDING,
      paymentMethod: PaymentMethod.CASH,
      message: 'Booking confirmed! Payment will be collected in Cash after ceremony completion.',
      booking: updatedBooking,
    };
  }

  /**
   * 4. Razorpay Webhook Handler
   */
  async handleWebhook(rawBody: any, signature: string) {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (webhookSecret && signature) {
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody))
        .digest('hex');

      if (expectedSignature !== signature) {
        throw new BadRequestException('Webhook signature verification failed.');
      }
    }

    const event = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
    const eventType = event.event;
    this.logger.log(`Received Razorpay webhook event: ${eventType}`);

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const paymentEntity = event.payload?.payment?.entity;
      const orderId = paymentEntity?.order_id;
      const paymentId = paymentEntity?.id;

      if (orderId) {
        const paymentRecord = await this.prisma.payment.findFirst({
          where: { razorpayOrderId: orderId },
        });

        if (paymentRecord && paymentRecord.paymentStatus !== PaymentStatus.SUCCESS) {
          await this.prisma.payment.update({
            where: { id: paymentRecord.id },
            data: {
              paymentStatus: PaymentStatus.SUCCESS,
              razorpayPaymentId: paymentId,
            },
          });

          if (paymentRecord.bookingId) {
            await this.prisma.booking.update({
              where: { id: paymentRecord.bookingId },
              data: { status: BookingStatus.CONFIRMED },
            });
          }
        }
      }
    } else if (eventType === 'payment.failed') {
      const paymentEntity = event.payload?.payment?.entity;
      const orderId = paymentEntity?.order_id;

      if (orderId) {
        await this.prisma.payment.updateMany({
          where: { razorpayOrderId: orderId },
          data: { paymentStatus: PaymentStatus.FAILED },
        });
      }
    }

    return { received: true };
  }

  /**
   * 5. Get Payment Details for Booking
   */
  async getPaymentForBooking(bookingId: string) {
    const booking = await this.findBooking(bookingId);
    return {
      bookingNumber: booking.bookingNumber,
      totalAmount: booking.totalAmount,
      status: booking.status,
      payments: booking.payments,
    };
  }

  // ── Shopping Order Razorpay Flow (Separate from Booking) ──

  async createShoppingOrderPayment(userId: string, orderId: string) {
    const customer = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!customer) throw new NotFoundException('Customer profile not found.');

    const order = await this.prisma.order.findFirst({
      where: { id: orderId, customerProfileId: customer.id },
      include: { payments: true, customerProfile: { include: { user: true } } },
    });
    if (!order) throw new NotFoundException('Order not found.');
    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Cannot initiate payment for a cancelled order.');
    }
    if (order.paymentStatus === PaymentStatus.SUCCESS) {
      throw new ConflictException('This order has already been paid.');
    }

    const amountInRupees = Number(order.totalAmount);
    const amountInPaise = Math.round(amountInRupees * 100);
    const currency = 'INR';

    const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!razorpayKeyId || !razorpayKeySecret) {
      throw new BadRequestException('Razorpay credentials are not configured on the server.');
    }

    const auth = Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString('base64');
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency,
        receipt: order.orderNumber,
        notes: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerEmail: order.customerProfile?.user?.email || 'devotee@devsutra.in',
        },
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      this.logger.error(`Razorpay Order API Error: ${JSON.stringify(errData)}`);
      throw new BadRequestException((errData as any)?.error?.description || 'Failed to create Razorpay order');
    }

    const rzpOrder = (await res.json()) as any;
    const paymentNumber = `PAY-ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const payment = await this.prisma.payment.create({
      data: {
        paymentNumber,
        orderId: order.id,
        amount: amountInRupees,
        currency,
        paymentMethod: PaymentMethod.RAZORPAY,
        paymentStatus: PaymentStatus.PENDING,
        razorpayOrderId: rzpOrder.id,
      },
    });

    return {
      paymentId: payment.id,
      orderId: order.id,
      orderNumber: order.orderNumber,
      razorpayOrderId: rzpOrder.id,
      razorpayKeyId,
      amount: amountInPaise,
      currency,
    };
  }

  async verifyShoppingOrderPayment(
    userId: string,
    dto: {
      orderId: string;
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    },
  ) {
    const customer = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!customer) throw new NotFoundException('Customer profile not found.');

    const order = await this.prisma.order.findFirst({
      where: { id: dto.orderId, customerProfileId: customer.id },
      include: { payments: true, orderItems: true },
    });
    if (!order) throw new NotFoundException('Order not found.');

    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!razorpayKeySecret) {
      throw new BadRequestException('Razorpay secret is not configured.');
    }

    const expectedSig = crypto
      .createHmac('sha256', razorpayKeySecret)
      .update(`${dto.razorpay_order_id}|${dto.razorpay_payment_id}`)
      .digest('hex');

    if (expectedSig !== dto.razorpay_signature) {
      throw new BadRequestException('Invalid Razorpay payment signature.');
    }

    const payment = order.payments.find((p) => p.razorpayOrderId === dto.razorpay_order_id);
    if (!payment) {
      throw new NotFoundException('Matching payment record not found for this order.');
    }

    if (payment.paymentStatus === PaymentStatus.SUCCESS) {
      return { verified: true, alreadyProcessed: true, orderId: order.id, paymentStatus: order.paymentStatus };
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          paymentStatus: PaymentStatus.SUCCESS,
          razorpayPaymentId: dto.razorpay_payment_id,
          razorpaySignature: dto.razorpay_signature,
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: PaymentStatus.SUCCESS,
          ...(order.status === OrderStatus.PENDING ? { status: OrderStatus.CONFIRMED } : {}),
        },
      });

      // Decrement inventory ONLY after verified payment
      for (const item of order.orderItems) {
        if (item.variantId) {
          const dec = await tx.productVariant.updateMany({
            where: { id: item.variantId, stockQuantity: { gte: item.quantity } },
            data: { stockQuantity: { decrement: item.quantity } },
          });
          if (dec.count === 0) {
            throw new BadRequestException('Selected product variant is out of stock.');
          }
        } else {
          const dec = await tx.product.updateMany({
            where: { id: item.productId, stockQuantity: { gte: item.quantity } },
            data: { stockQuantity: { decrement: item.quantity } },
          });
          if (dec.count === 0) {
            throw new BadRequestException('Selected product is out of stock.');
          }
        }
      }

      // Clear customer cart items once payment is verified
      const cart = await tx.cart.findUnique({ where: { customerProfileId: customer.id } });
      if (cart) {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      }
    });

    try {
      await this.prisma.notification.create({
        data: {
          userId,
          title: 'Gemstone & Store Payment Verified',
          message: `Payment confirmed for order #${order.orderNumber} (₹${order.totalAmount}).`,
          type: 'ORDER',
          link: '/customer/orders',
        },
      });
    } catch {}

    return { verified: true, orderId: order.id, orderNumber: order.orderNumber, paymentStatus: PaymentStatus.SUCCESS };
  }

  async handleShoppingOrderWebhook(body: any, signature: string) {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (webhookSecret && signature) {
      const expectedSig = crypto
        .createHmac('sha256', webhookSecret)
        .update(JSON.stringify(body))
        .digest('hex');
      if (expectedSig !== signature) {
        throw new BadRequestException('Invalid webhook signature.');
      }
    }

    const event = body?.event;
    const eventId = body?.payload?.payment?.entity?.id || body?.payload?.refund?.entity?.id || undefined;

    if (event === 'payment.captured') {
      const rzpOrderId = body?.payload?.payment?.entity?.order_id;
      const rzpPaymentId = body?.payload?.payment?.entity?.id;
      if (rzpOrderId) {
        const payment = await this.prisma.payment.findFirst({
          where: { razorpayOrderId: rzpOrderId, orderId: { not: null } },
          include: { order: { include: { orderItems: true } } },
        });
        if (payment && payment.paymentStatus !== PaymentStatus.SUCCESS && payment.order) {
          await this.prisma.$transaction(async (tx) => {
            await tx.payment.update({
              where: { id: payment.id },
              data: { paymentStatus: PaymentStatus.SUCCESS, razorpayPaymentId: rzpPaymentId },
            });
            await tx.order.update({
              where: { id: payment.orderId! },
              data: {
                paymentStatus: PaymentStatus.SUCCESS,
                ...(payment.order!.status === OrderStatus.PENDING ? { status: OrderStatus.CONFIRMED } : {}),
              },
            });
            for (const item of payment.order!.orderItems) {
              if (item.variantId) {
                await tx.productVariant.updateMany({
                  where: { id: item.variantId, stockQuantity: { gte: item.quantity } },
                  data: { stockQuantity: { decrement: item.quantity } },
                });
              } else {
                await tx.product.updateMany({
                  where: { id: item.productId, stockQuantity: { gte: item.quantity } },
                  data: { stockQuantity: { decrement: item.quantity } },
                });
              }
            }
          });
        }
      }
    } else if (event === 'payment.failed') {
      const rzpOrderId = body?.payload?.payment?.entity?.order_id;
      if (rzpOrderId) {
        const payment = await this.prisma.payment.findFirst({
          where: { razorpayOrderId: rzpOrderId, orderId: { not: null } },
        });
        if (payment && payment.paymentStatus === PaymentStatus.PENDING) {
          await this.prisma.$transaction(async (tx) => {
            await tx.payment.update({
              where: { id: payment.id },
              data: { paymentStatus: PaymentStatus.FAILED },
            });
            await tx.order.update({
              where: { id: payment.orderId! },
              data: { paymentStatus: PaymentStatus.FAILED },
            });
          });
        }
      }
    } else if (event === 'refund.created' || event === 'refund.processed' || event === 'refund.failed') {
      const refundEntity = body?.payload?.refund?.entity;
      if (refundEntity?.id && refundEntity?.payment_id) {
        const payment = await this.prisma.payment.findFirst({
          where: { razorpayPaymentId: refundEntity.payment_id, orderId: { not: null } },
        });
        if (payment) {
          const refundStatus =
            event === 'refund.processed' ? 'PROCESSED' : event === 'refund.failed' ? 'FAILED' : 'PENDING';
          const refundAmount = Number(refundEntity.amount || 0) / 100;

          await this.prisma.$transaction(async (tx) => {
            await tx.refund.upsert({
              where: { razorpayRefundId: refundEntity.id },
              update: {
                status: refundStatus,
                ...(refundStatus === 'PROCESSED' ? { processedAt: new Date() } : {}),
              },
              create: {
                paymentId: payment.id,
                razorpayRefundId: refundEntity.id,
                amount: refundAmount,
                status: refundStatus,
                webhookEventId: eventId,
                ...(refundStatus === 'PROCESSED' ? { processedAt: new Date() } : {}),
              },
            });

            const processedAgg = await tx.refund.aggregate({
              where: { paymentId: payment.id, status: 'PROCESSED' },
              _sum: { amount: true },
            });
            const processedSum = Number(processedAgg._sum.amount || 0);
            const totalPaid = Number(payment.amount);
            const newPayStatus =
              processedSum >= totalPaid
                ? PaymentStatus.REFUNDED
                : processedSum > 0
                  ? PaymentStatus.PARTIALLY_REFUNDED
                  : payment.paymentStatus;

            await tx.payment.update({
              where: { id: payment.id },
              data: { paymentStatus: newPayStatus },
            });
            await tx.order.update({
              where: { id: payment.orderId! },
              data: { paymentStatus: newPayStatus },
            });
          });
        }
      }
    }

    return { received: true };
  }

  async refundShoppingOrder(
    orderId: string,
    dto: { amount: number; reason?: string; razorpayRefundId?: string },
  ) {
    if (!dto.amount || dto.amount <= 0) {
      throw new BadRequestException('Refund amount must be greater than 0.');
    }

    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findFirst({
        where: {
          orderId,
          paymentStatus: { in: [PaymentStatus.SUCCESS, PaymentStatus.PARTIALLY_REFUNDED] },
        },
        include: { refunds: true },
      });

      if (!payment) {
        throw new NotFoundException('No refundable payment found for this order.');
      }

      const existingSum = payment.refunds
        .filter((r) => r.status !== 'FAILED')
        .reduce((sum, r) => sum + Number(r.amount), 0);

      if (existingSum + dto.amount > Number(payment.amount)) {
        throw new BadRequestException(
          `Refund exceeds captured amount. Remaining refundable: ${Number(payment.amount) - existingSum}`,
        );
      }

      const refundId = dto.razorpayRefundId || `rfnd_manual_${Date.now()}`;
      const refund = await tx.refund.create({
        data: {
          paymentId: payment.id,
          razorpayRefundId: refundId,
          amount: dto.amount,
          status: 'PROCESSED',
          reason: dto.reason,
          processedAt: new Date(),
        },
      });

      const newTotalRefunded = existingSum + dto.amount;
      const newPayStatus =
        newTotalRefunded >= Number(payment.amount)
          ? PaymentStatus.REFUNDED
          : PaymentStatus.PARTIALLY_REFUNDED;

      await tx.payment.update({
        where: { id: payment.id },
        data: { paymentStatus: newPayStatus },
      });
      await tx.order.update({
        where: { id: orderId },
        data: { paymentStatus: newPayStatus },
      });

      return { refund, paymentStatus: newPayStatus, totalRefunded: newTotalRefunded };
    });
  }
}
