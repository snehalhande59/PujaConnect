import { Injectable, NotFoundException, OnModuleInit, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { TWELVE_RASHI_GEMSTONES, RASHI_GEMSTONE_DISCLOSURE } from './rashi-gemstone-mapping';

@Injectable()
export class ProductsService implements OnModuleInit {
  private readonly logger = new Logger(ProductsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.ensureDefaultProducts();
  }

  async ensureDefaultProducts() {
    try {
      const defaultProducts = [
        {
          name: 'सत्यनारायण महापूजा संपूर्ण किट (ताट) - Satyanarayan Complete Kit',
          slug: 'satyanarayan-mahapuja-complete-kit',
          description: 'नारळ (श्रीफळ), ताजी फुले व दुर्वा, तांब्या-पितळी दिवा, शुद्ध पूजा तेल, वाती, हळद-कुंकू, अक्षता, सुपारी, विड्याची पाने, जानवे, अत्तर, भीमसेनी कापूर, अगरबत्ती, धूप, गंगाजल, पंचामृत घटक, रांगोळी सहित १००% शुद्ध पूजा थाळी.',
          category: 'Kits & Combos',
          price: 1299,
          discountPrice: 1599,
          stockQuantity: 100,
          images: ['https://images.unsplash.com/photo-1609358905581-e5382c45162a?auto=format&fit=crop&w=600&q=80'],
          isActive: true,
        },
        {
          name: 'गृहप्रवेश व वास्तुशांती महापूजा किट - Griha Pravesh & Vastu Kit',
          slug: 'griha-pravesh-vastu-shanti-kit',
          description: 'श्रीफळ नारळ (३), फुले-हार, पितळी समई व दिवा, शुद्ध गायीचे तूप, तीळ तेल, वाती, हळद-कुंकू, रांगोळी, नवग्रह धान्य, नवग्रह समिधा, गुग्गुळ, लोभान, कापूर, धूप, पंचरत्न, लाल कापड, कलश, गंगाजल सहित १००% शुद्ध किट.',
          category: 'Kits & Combos',
          price: 2499,
          discountPrice: 2999,
          stockQuantity: 50,
          images: ['https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80'],
          isActive: true,
        },
        {
          name: 'महा रुद्राभिषेक विधी ताट व किट - Rudrabhishek Sacred Thali',
          slug: 'rudrabhishek-sacred-thali-kit',
          description: 'शुद्ध बेलपत्र (१०८), भस्म, चंदन, अत्तर, शुद्ध मध, गंगाजल, गायीचे दूध व तूप घटक, कापूर, दिवा, तीळ तेल, वाती, अक्षता, काळे तीळ, दुर्वा, धूप बत्ती, पंचामृत.',
          category: 'Kits & Combos',
          price: 1499,
          discountPrice: 1799,
          stockQuantity: 75,
          images: ['https://images.unsplash.com/photo-1620802051782-725fa33be063?auto=format&fit=crop&w=600&q=80'],
          isActive: true,
        },
        {
          name: 'श्री गणेश व अथर्वशीर्ष संपूर्ण पूजा थाळी - Shri Ganesh Puja Thali',
          slug: 'shri-ganesh-puja-thali-kit',
          description: 'नारळ, दुर्वा (२१ जुड्या), लाल फुले, अष्टगंध, शेंदूर, हळद-कुंकू, मोदक साहित्य, कापसाची वस्त्रमाळ, अगरबत्ती, कापूर, तांब्याचा दिवा, शुद्ध तेल, विड्याची पाने, सुपारी.',
          category: 'Kits & Combos',
          price: 899,
          discountPrice: 1099,
          stockQuantity: 120,
          images: ['https://images.unsplash.com/photo-1567591414240-e221371e7d23?auto=format&fit=crop&w=600&q=80'],
          isActive: true,
        },
        {
          name: 'दैनिक नित्य पूजा साहित्य कॉम्बो (ताट) - Daily Puja Combo',
          slug: 'daily-nitya-puja-combo-thali',
          description: 'शुद्ध पूजा तेल (५०० मिली), फुलवाती व लांब वाती (१०० नग), भीमसेनी कापूर, सुवासिक अगरबत्ती, हळद-कुंकू-अक्षता डबी, रांगोळी, तांब्याची छोटी वाटी व आचमनी.',
          category: 'Kits & Combos',
          price: 499,
          discountPrice: 649,
          stockQuantity: 200,
          images: ['https://images.unsplash.com/photo-1596704017254-9b121068fb31?auto=format&fit=crop&w=600&q=80'],
          isActive: true,
        },
        {
          name: 'हवन व यज्ञ संपूर्ण समिधा किट - Sacred Havan & Yagya Kit',
          slug: 'sacred-havan-yagya-samidha-kit',
          description: 'पळस, आंबा, खैर समिधा, दशांग धूप, कापूर, १००% शुद्ध गायीचे तूप, नवग्रह लाकडे, लोभान व हविष्यान्न.',
          category: 'Havan & Yagya',
          price: 999,
          discountPrice: 1299,
          stockQuantity: 60,
          images: ['https://images.unsplash.com/photo-1609358905581-e5382c45162a?auto=format&fit=crop&w=600&q=80'],
          isActive: true,
        },
      ];

      for (const prod of defaultProducts) {
        const existing = await this.prisma.product.findUnique({ where: { slug: prod.slug } });
        if (!existing) {
          await this.prisma.product.create({
            data: prod,
          });
        }
      }

      const defaultRashiGemstones = [
        {
          name: 'लाल पोवळे / मूंगा (Red Coral / Moonga)',
          slug: 'red-coral-moonga-ratna',
          description: 'Traditional Vedic Red Coral (Praval / Moonga) associated with Mars (Mangal) for Mesha (Aries) and Vrishchik (Scorpio) Rashis.',
          category: 'Gemstones',
          subCategory: 'Red Coral',
          productType: 'GEMSTONE',
          planetAssociation: 'Mars',
          price: 3499,
          discountPrice: 2999,
          stockQuantity: 18,
          awaitingImage: false,
          images: ['https://puja-connect-rho.vercel.app/images/gemstones/red-coral-moonga.png'],
          metadata: {
            marathiName: 'पोवळे (मूंगा / प्रवाळ)',
            originalGemstoneName: 'Red Coral (Moonga / Praval)',
            rashiAssociations: ['Mesha', 'Vrishchik'],
            rulingPlanet: 'Mars',
            naturalOrSynthetic: 'Natural',
            treatmentDisclosure: 'Untreated / Traditional Polish',
          },
          variants: [
            { name: '5.25 Ratti (4.75 Carat)', sku: 'GEM-CORAL-525R', price: 2999, stockQuantity: 10 },
            { name: '7.25 Ratti (6.50 Carat)', sku: 'GEM-CORAL-725R', price: 4299, stockQuantity: 8 },
          ],
        },
        {
          name: 'हिरा / व्हाईट नीलम (Diamond / Heera)',
          slug: 'diamond-heera-ratna',
          description: 'Traditional Vedic Diamond (Heera) associated with Venus (Shukra) for Vrishabh (Taurus) and Tula (Libra) Rashis.',
          category: 'Gemstones',
          subCategory: 'Diamond',
          productType: 'GEMSTONE',
          planetAssociation: 'Venus',
          price: 12999,
          discountPrice: 11499,
          stockQuantity: 12,
          awaitingImage: false,
          images: ['https://puja-connect-rho.vercel.app/images/gemstones/diamond-heera.png'],
          metadata: {
            marathiName: 'हिरा (डायमंड)',
            originalGemstoneName: 'Diamond (Heera)',
            rashiAssociations: ['Vrishabh', 'Tula'],
            rulingPlanet: 'Venus',
            naturalOrSynthetic: 'Natural',
            treatmentDisclosure: 'Untreated',
          },
          variants: [
            { name: '0.50 Carat', sku: 'GEM-HEERA-050C', price: 11499, stockQuantity: 7 },
            { name: '1.00 Carat', sku: 'GEM-HEERA-100C', price: 21999, stockQuantity: 5 },
          ],
        },
        {
          name: 'दक्षिण समुद्री मोती (Natural Pearl / Moti)',
          slug: 'pearl-moti-ratna',
          description: 'Traditional Vedic Natural Pearl (Moti) associated with Moon (Chandra) for Karka (Cancer) Rashi.',
          category: 'Gemstones',
          subCategory: 'Pearl',
          productType: 'GEMSTONE',
          planetAssociation: 'Moon',
          price: 2799,
          discountPrice: 2299,
          stockQuantity: 22,
          awaitingImage: false,
          images: ['https://puja-connect-rho.vercel.app/images/gemstones/pearl-moti.jpg'],
          metadata: {
            marathiName: 'मोती (पर्ल)',
            originalGemstoneName: 'Pearl (Moti)',
            rashiAssociations: ['Karka'],
            rulingPlanet: 'Moon',
            naturalOrSynthetic: 'Natural',
            treatmentDisclosure: 'Untreated',
          },
          variants: [
            { name: '5.25 Ratti (4.75 Carat)', sku: 'GEM-MOTI-525R', price: 2299, stockQuantity: 12 },
            { name: '7.25 Ratti (6.50 Carat)', sku: 'GEM-MOTI-725R', price: 3299, stockQuantity: 10 },
          ],
        },
        {
          name: 'माणिक (Natural Ruby / Manik)',
          slug: 'ruby-manik-ratna',
          description: 'Traditional Vedic Ruby (Manik) associated with Sun (Surya) for Simha (Leo) Rashi.',
          category: 'Gemstones',
          subCategory: 'Ruby',
          productType: 'GEMSTONE',
          planetAssociation: 'Sun',
          price: 6999,
          discountPrice: 5999,
          stockQuantity: 14,
          awaitingImage: false,
          images: ['https://puja-connect-rho.vercel.app/images/gemstones/ruby-manik.jpg'],
          metadata: {
            marathiName: 'माणिक (रूबी)',
            originalGemstoneName: 'Ruby (Manik)',
            rashiAssociations: ['Simha'],
            rulingPlanet: 'Sun',
            naturalOrSynthetic: 'Natural',
            treatmentDisclosure: 'Untreated',
          },
          variants: [
            { name: '4.25 Ratti (3.85 Carat)', sku: 'GEM-MANIK-425R', price: 5999, stockQuantity: 8 },
            { name: '6.25 Ratti (5.65 Carat)', sku: 'GEM-MANIK-625R', price: 8499, stockQuantity: 6 },
          ],
        },
      ];

      for (const gem of defaultRashiGemstones) {
        const existingGem = await this.prisma.product.findUnique({ where: { slug: gem.slug } });
        if (!existingGem) {
          const { variants, ...prodData } = gem;
          await this.prisma.product.create({
            data: {
              ...prodData,
              variants: {
                create: variants,
              },
            },
          });
        }
      }
    } catch (e: any) {
      this.logger.warn(`Could not seed default products: ${e?.message}`);
    }
  }

  async findAll(params?: {
    productType?: string;
    category?: string;
    subCategory?: string;
    search?: string;
    planet?: string;
    rashi?: string;
    sort?: string;
  }) {
    const where: Prisma.ProductWhereInput = {
      isActive: true,
      isDeleted: false,
    };

    if (params?.productType) {
      where.productType = params.productType.trim().toUpperCase();
    }

    if (params?.category && params.category !== 'All' && params.category !== 'All Categories') {
      where.category = { contains: params.category.trim(), mode: 'insensitive' };
    }

    if (params?.subCategory) {
      where.subCategory = { contains: params.subCategory.trim(), mode: 'insensitive' };
    }

    if (params?.planet) {
      where.planetAssociation = { contains: params.planet.trim(), mode: 'insensitive' };
    }

    if (params?.search) {
      where.OR = [
        { name: { contains: params.search.trim(), mode: 'insensitive' } },
        { description: { contains: params.search.trim(), mode: 'insensitive' } },
        { category: { contains: params.search.trim(), mode: 'insensitive' } },
      ];
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
    if (params?.sort === 'price_asc') orderBy = { price: 'asc' };
    else if (params?.sort === 'price_desc') orderBy = { price: 'desc' };

    const results = await this.prisma.product.findMany({
      where,
      include: {
        variants: {
          where: { isActive: true },
          orderBy: { price: 'asc' },
        },
      },
      orderBy,
    });

    if (params?.rashi) {
      const rNorm = params.rashi.trim().toLowerCase();
      const mapping = TWELVE_RASHI_GEMSTONES.find(
        (r) =>
          r.key.toLowerCase() === rNorm ||
          r.nameEn.toLowerCase().includes(rNorm) ||
          r.nameMr.includes(params.rashi!.trim()),
      );
      return results.filter((prod) => this.productMatchesRashi(prod, rNorm, mapping));
    }

    return results;
  }

  private productMatchesRashi(prod: any, rashiKeyLower: string, mapping?: (typeof TWELVE_RASHI_GEMSTONES)[number]): boolean {
    const meta: any = prod.metadata || {};
    const explicitRashis: string[] = Array.isArray(meta.rashiAssociations) ? meta.rashiAssociations : [];
    if (explicitRashis.some((r) => String(r).toLowerCase() === rashiKeyLower || String(r).toLowerCase().includes(rashiKeyLower))) {
      return true;
    }
    if (mapping) {
      if (prod.planetAssociation && prod.planetAssociation.toLowerCase().includes(mapping.rulingPlanet.toLowerCase())) {
        return true;
      }
      const haystack = `${prod.name || ''} ${prod.subCategory || ''} ${meta.originalGemstoneName || ''}`.toLowerCase();
      if (mapping.gemstoneKeywords.some((kw) => haystack.includes(kw.toLowerCase()))) {
        return true;
      }
    }
    return false;
  }

  async getRashisWithGemstones() {
    const gemstones = await this.prisma.product.findMany({
      where: {
        isActive: true,
        isDeleted: false,
        OR: [
          { productType: 'GEMSTONE' },
          { category: { contains: 'Gemstone', mode: 'insensitive' } },
        ],
      },
      include: {
        variants: {
          where: { isActive: true },
          orderBy: { price: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const rashis = TWELVE_RASHI_GEMSTONES.map((rashi) => {
      const matchingProducts = gemstones.filter((g) =>
        this.productMatchesRashi(g, rashi.key.toLowerCase(), rashi),
      );
      const primaryProduct = matchingProducts[0] || null;
      const thumbnail =
        primaryProduct && Array.isArray(primaryProduct.images) && primaryProduct.images.length > 0 && !primaryProduct.awaitingImage
          ? primaryProduct.images[0]
          : null;

      return {
        ...rashi,
        thumbnail,
        availableCount: matchingProducts.length,
        products: matchingProducts,
      };
    });

    return {
      disclosure: RASHI_GEMSTONE_DISCLOSURE,
      rashis,
    };
  }

  async findByIdOrSlug(idOrSlug: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);

    const product = await this.prisma.product.findFirst({
      where: isUuid
        ? { id: idOrSlug, isActive: true, isDeleted: false }
        : { slug: idOrSlug, isActive: true, isDeleted: false },
      include: {
        variants: {
          where: { isActive: true },
          orderBy: { price: 'asc' },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found.');
    }

    return product;
  }

  async getWishlist(userId: string) {
    const customer = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!customer) return [];
    return this.prisma.wishlistItem.findMany({
      where: { customerProfileId: customer.id },
      include: {
        product: {
          include: {
            variants: { where: { isActive: true }, orderBy: { price: 'asc' } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addToWishlist(userId: string, productId: string) {
    const customer = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!customer) throw new NotFoundException('Customer profile not found.');
    const product = await this.prisma.product.findFirst({
      where: { id: productId, isActive: true, isDeleted: false },
    });
    if (!product) throw new NotFoundException('Product not found.');

    await this.prisma.wishlistItem.upsert({
      where: { customerProfileId_productId: { customerProfileId: customer.id, productId } },
      update: {},
      create: { customerProfileId: customer.id, productId },
    });

    return this.getWishlist(userId);
  }

  async removeFromWishlist(userId: string, productId: string) {
    const customer = await this.prisma.customerProfile.findUnique({ where: { userId } });
    if (!customer) return [];
    await this.prisma.wishlistItem.deleteMany({
      where: { customerProfileId: customer.id, productId },
    });
    return this.getWishlist(userId);
  }
}
