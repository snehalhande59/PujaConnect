import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  private async getOrCreateCart(userId: string) {
    let customer = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!customer) {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      customer = await this.prisma.customerProfile.create({
        data: {
          userId,
          firstName: user?.email.split('@')[0] || 'Devotee',
          lastName: '',
        },
      });
    }

    let cart = await this.prisma.cart.findUnique({
      where: { customerProfileId: customer.id },
    });

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: { customerProfileId: customer.id },
      });
    }

    return cart;
  }

  async getCart(userId: string) {
    const cart = await this.getOrCreateCart(userId);
    const items = await this.prisma.cartItem.findMany({
      where: { cartId: cart.id },
      include: { product: true, variant: true },
      orderBy: { createdAt: 'desc' },
    });

    let subtotal = 0;
    let gstAmount = 0;
    let shippingFee = 0;

    for (const item of items) {
      const unitPrice = Number(
        item.variant
          ? item.variant.discountPrice ?? item.variant.price
          : item.product.discountPrice ?? item.product.price,
      );
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;
      gstAmount += (lineTotal * Number(item.product.gstRate || 0)) / 100;
      shippingFee = Math.max(shippingFee, Number(item.product.shippingFee || 0));
    }

    subtotal = Math.round(subtotal * 100) / 100;
    gstAmount = Math.round(gstAmount * 100) / 100;
    shippingFee = Math.round(shippingFee * 100) / 100;
    const totalAmount = Math.round((subtotal + gstAmount + shippingFee) * 100) / 100;

    return {
      cartId: cart.id,
      items,
      totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      gstAmount,
      shippingFee,
      totalAmount,
    };
  }

  async addItem(userId: string, productId: string, quantity: number = 1, variantId?: string) {
    if (quantity <= 0) throw new BadRequestException('Quantity must be greater than 0');

    const cart = await this.getOrCreateCart(userId);
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive || product.isDeleted) {
      throw new NotFoundException('Product not found or unavailable.');
    }

    let availableStock = product.stockQuantity;
    if (variantId) {
      const variant = await this.prisma.productVariant.findFirst({
        where: { id: variantId, productId, isActive: true },
      });
      if (!variant) {
        throw new BadRequestException('Selected variant does not belong to this product or is inactive.');
      }
      availableStock = variant.stockQuantity;
    }

    const existingItem = await this.prisma.cartItem.findFirst({
      where: { cartId: cart.id, productId, variantId: variantId ?? null },
    });

    const newQuantity = (existingItem?.quantity || 0) + quantity;
    if (availableStock < newQuantity) {
      throw new BadRequestException(`Only ${availableStock} unit(s) available in stock.`);
    }

    if (existingItem) {
      await this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQuantity },
      });
    } else {
      await this.prisma.cartItem.create({
        data: { cartId: cart.id, productId, variantId: variantId ?? null, quantity },
      });
    }

    return this.getCart(userId);
  }

  async updateItemQuantity(userId: string, cartItemId: string, quantity: number) {
    const cart = await this.getOrCreateCart(userId);
    const item = await this.prisma.cartItem.findUnique({
      where: { id: cartItemId },
      include: { product: true, variant: true },
    });
    if (!item || item.cartId !== cart.id) {
      throw new NotFoundException('Cart item not found.');
    }

    if (quantity <= 0) {
      await this.prisma.cartItem.delete({ where: { id: cartItemId } });
    } else {
      if (!item.product.isActive || item.product.isDeleted) {
        throw new BadRequestException('This product is no longer available.');
      }
      const availableStock = item.variant ? item.variant.stockQuantity : item.product.stockQuantity;
      if (availableStock < quantity) {
        throw new BadRequestException(`Only ${availableStock} unit(s) available in stock.`);
      }
      await this.prisma.cartItem.update({
        where: { id: cartItemId },
        data: { quantity },
      });
    }

    return this.getCart(userId);
  }

  async updateItemVariant(userId: string, cartItemId: string, variantId: string) {
    const cart = await this.getOrCreateCart(userId);
    const item = await this.prisma.cartItem.findUnique({ where: { id: cartItemId } });
    if (!item || item.cartId !== cart.id) {
      throw new NotFoundException('Cart item not found.');
    }

    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId, productId: item.productId, isActive: true },
    });
    if (!variant) {
      throw new BadRequestException('Selected weight variant is unavailable for this product.');
    }
    if (variant.stockQuantity < item.quantity) {
      throw new BadRequestException(`Only ${variant.stockQuantity} unit(s) available for ${variant.name}.`);
    }

    const existingWithVariant = await this.prisma.cartItem.findFirst({
      where: { cartId: cart.id, productId: item.productId, variantId },
    });

    if (existingWithVariant && existingWithVariant.id !== item.id) {
      const combinedQty = existingWithVariant.quantity + item.quantity;
      if (variant.stockQuantity < combinedQty) {
        throw new BadRequestException(`Only ${variant.stockQuantity} unit(s) available for ${variant.name}.`);
      }
      await this.prisma.$transaction([
        this.prisma.cartItem.update({ where: { id: existingWithVariant.id }, data: { quantity: combinedQty } }),
        this.prisma.cartItem.delete({ where: { id: item.id } }),
      ]);
    } else {
      await this.prisma.cartItem.update({
        where: { id: cartItemId },
        data: { variantId },
      });
    }

    return this.getCart(userId);
  }

  async removeItem(userId: string, cartItemId: string) {
    const cart = await this.getOrCreateCart(userId);
    const item = await this.prisma.cartItem.findUnique({ where: { id: cartItemId } });
    if (!item || item.cartId !== cart.id) {
      throw new NotFoundException('Cart item not found.');
    }

    await this.prisma.cartItem.delete({ where: { id: cartItemId } });
    return this.getCart(userId);
  }

  async clearCart(userId: string) {
    const cart = await this.getOrCreateCart(userId);
    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return { success: true, message: 'Cart cleared.' };
  }
}
