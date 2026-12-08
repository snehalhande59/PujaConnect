import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createOrderFromCart(
    userId: string,
    shippingAddressId?: string,
    paymentDetails?: any,
    directItems?: Array<{ productId: string; variantId?: string; quantity: number }>,
    couponCode?: string,
  ) {
    // 1. Ensure customer profile exists
    let customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
      include: { user: true },
    });

    if (!customer) {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user) throw new NotFoundException('User account not found.');

      customer = await this.prisma.customerProfile.create({
        data: {
          userId,
          firstName: user.email?.split('@')[0] || 'Devotee',
          lastName: 'Customer',
          city: 'Pune',
          state: 'Maharashtra',
        },
        include: { user: true },
      });
    }

    // 2. Validate shipping address
    let address: any = null;
    if (shippingAddressId) {
      address = await this.prisma.address.findFirst({
        where: { id: shippingAddressId, customerProfileId: customer.id },
      }).catch(() => null);
    }

    if (!address) {
      address = await this.prisma.address.findFirst({
        where: { customerProfileId: customer.id },
        orderBy: { isDefault: 'desc' },
      });
    }

    if (!address) {
      throw new BadRequestException('Delivery address is required before checkout.');
    }

    // 3. Resolve order items strictly from authenticated Cart or explicit directItems with server-side validation
    const cart = await this.prisma.cart.findUnique({
      where: { customerProfileId: customer.id },
      include: {
        items: {
          include: { product: true, variant: true },
        },
      },
    });

    const sourceItems: Array<{ productId: string; variantId?: string; quantity: number }> =
      cart && cart.items.length > 0
        ? cart.items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId || undefined,
            quantity: i.quantity,
          }))
        : Array.isArray(directItems)
          ? directItems
          : [];

    if (sourceItems.length === 0) {
      throw new BadRequestException('Shopping cart is empty. Please add products before checkout.');
    }

    const orderItemsData: Array<{
      productId: string;
      variantId?: string;
      variantName?: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
    }> = [];

    let subtotal = 0;
    let taxAmount = 0;
    let shippingFee = 0;

    for (const si of sourceItems) {
      const qty = Number(si.quantity || 0);
      if (!Number.isInteger(qty) || qty <= 0) {
        throw new BadRequestException('Invalid item quantity.');
      }

      const product = await this.prisma.product.findUnique({ where: { id: si.productId } });
      if (!product || !product.isActive || product.isDeleted) {
        throw new BadRequestException('One or more selected products are no longer available.');
      }

      let unitPrice = Number(product.discountPrice ?? product.price);
      let availableStock = product.stockQuantity;
      let resolvedVariantName: string | undefined;

      if (si.variantId) {
        const variant = await this.prisma.productVariant.findFirst({
          where: { id: si.variantId, productId: product.id, isActive: true },
        });
        if (!variant) {
          throw new BadRequestException(`Selected variant for ${product.name} is unavailable.`);
        }
        unitPrice = Number(variant.discountPrice ?? variant.price);
        availableStock = variant.stockQuantity;
        resolvedVariantName = variant.name;
      }

      if (availableStock < qty) {
        throw new BadRequestException(
          `Insufficient stock for ${product.name}${resolvedVariantName ? ` (${resolvedVariantName})` : ''}. Only ${availableStock} left.`,
        );
      }

      const lineTotal = Math.round(unitPrice * qty * 100) / 100;
      subtotal += lineTotal;
      taxAmount += Math.round(((lineTotal * Number(product.gstRate || 0)) / 100) * 100) / 100;
      shippingFee = Math.max(shippingFee, Number(product.shippingFee || 0));

      orderItemsData.push({
        productId: product.id,
        ...(si.variantId ? { variantId: si.variantId } : {}),
        ...(resolvedVariantName ? { variantName: resolvedVariantName } : {}),
        quantity: qty,
        unitPrice,
        totalPrice: lineTotal,
      });
    }

    subtotal = Math.round(subtotal * 100) / 100;
    taxAmount = Math.round(taxAmount * 100) / 100;
    if (shippingFee === 0 && subtotal < 999) {
      shippingFee = 79;
    }

    // Optional coupon validation
    let discountAmount = 0;
    let appliedCoupon: string | undefined;
    if (couponCode?.trim()) {
      const coupon = await this.prisma.coupon.findUnique({
        where: { code: couponCode.trim().toUpperCase() },
      });
      if (coupon && coupon.isActive) {
        const now = new Date();
        if (now >= coupon.validFrom && now <= coupon.validUntil && subtotal >= Number(coupon.minSpend || 0)) {
          const pct = Number(coupon.discountPct || 0);
          discountAmount = pct > 0 ? (subtotal * pct) / 100 : Number(coupon.discountAmount || 0);
          if (coupon.maxDiscount && Number(coupon.maxDiscount) > 0 && discountAmount > Number(coupon.maxDiscount)) {
            discountAmount = Number(coupon.maxDiscount);
          }
          discountAmount = Math.min(subtotal, Math.round(discountAmount * 100) / 100);
          appliedCoupon = coupon.code;
        }
      }
    }

    const totalAmount = Math.max(0, Math.round((subtotal + taxAmount + shippingFee - discountAmount) * 100) / 100);
    const orderNumber = `ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const isCash = paymentDetails?.method === 'CASH';

    // Never mark an online Razorpay order as PAID from a frontend-only message.
    // Online orders start in PENDING status until Razorpay HMAC verification succeeds.
    const order = await this.prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          customerProfileId: customer.id,
          shippingAddressId: address.id,
          subtotal,
          taxAmount,
          shippingFee,
          discountAmount,
          totalAmount,
          couponCode: appliedCoupon,
          status: isCash ? OrderStatus.CONFIRMED : OrderStatus.PENDING,
          paymentStatus: PaymentStatus.PENDING,
          orderItems: {
            create: orderItemsData,
          },
        },
        include: {
          orderItems: {
            include: { product: true, variant: true },
          },
          shippingAddress: true,
        },
      });

      if (isCash) {
        // Reserve stock for confirmed Cash On Delivery order
        for (const item of orderItemsData) {
          if (item.variantId) {
            const dec = await tx.productVariant.updateMany({
              where: { id: item.variantId, stockQuantity: { gte: item.quantity } },
              data: { stockQuantity: { decrement: item.quantity } },
            });
            if (dec.count === 0) throw new BadRequestException('Selected variant went out of stock.');
          } else {
            const dec = await tx.product.updateMany({
              where: { id: item.productId, stockQuantity: { gte: item.quantity } },
              data: { stockQuantity: { decrement: item.quantity } },
            });
            if (dec.count === 0) throw new BadRequestException('Selected product went out of stock.');
          }
        }

        await tx.payment.create({
          data: {
            paymentNumber: `PAY-COD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`,
            orderId: created.id,
            amount: totalAmount,
            currency: 'INR',
            paymentMethod: PaymentMethod.CASH,
            paymentStatus: PaymentStatus.PENDING,
            metadata: { mode: 'CASH_ON_DELIVERY' },
          },
        });

        if (cart) {
          await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
        }
      }

      return created;
    });

    if (isCash) {
      try {
        await this.prisma.notification.create({
          data: {
            userId,
            title: 'Store Order Confirmed (COD)',
            message: `Your order #${orderNumber} for ₹${totalAmount} has been placed with Cash on Delivery.`,
            type: 'ORDER',
            link: '/customer/orders',
          },
        });
      } catch {}
    }

    return order;
  }

  async getMyOrders(userId: string) {
    const customer = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!customer) return [];

    return this.prisma.order.findMany({
      where: { customerProfileId: customer.id },
      include: {
        orderItems: {
          include: { product: true, variant: true },
        },
        shippingAddress: true,
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
