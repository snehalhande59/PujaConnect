import { Controller, Get, Post, Delete, Param, Query, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { ProductsService } from './products.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({ summary: 'List store products (Puja Kits, Gemstones, Rudraksha, Samagri) with filters & sort' })
  @ApiQuery({ name: 'productType', required: false })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'subCategory', required: false })
  @ApiQuery({ name: 'planet', required: false })
  @ApiQuery({ name: 'rashi', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'sort', required: false })
  async findAll(
    @Query('productType') productType?: string,
    @Query('category') category?: string,
    @Query('subCategory') subCategory?: string,
    @Query('planet') planet?: string,
    @Query('rashi') rashi?: string,
    @Query('search') search?: string,
    @Query('sort') sort?: string,
  ) {
    return this.productsService.findAll({ productType, category, subCategory, planet, rashi, search, sort });
  }

  @Get('rashis')
  @ApiOperation({ summary: 'Get 12 Vedic Rashis mapped with verified gemstone inventory from PostgreSQL' })
  async getRashisWithGemstones() {
    return this.productsService.getRashisWithGemstones();
  }

  @Get('wishlist/me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @ApiOperation({ summary: 'Get authenticated customer wishlist' })
  async getWishlist(@CurrentUser() user: any) {
    return this.productsService.getWishlist(user.id);
  }

  @Post(':id/wishlist')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @ApiOperation({ summary: 'Add product to wishlist' })
  async addToWishlist(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.addToWishlist(user.id, id);
  }

  @Delete(':id/wishlist')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @ApiOperation({ summary: 'Remove product from wishlist' })
  async removeFromWishlist(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.removeFromWishlist(user.id, id);
  }

  @Get(':idOrSlug')
  @ApiOperation({ summary: 'Get product details by ID or Slug' })
  async findOne(@Param('idOrSlug') idOrSlug: string) {
    return this.productsService.findByIdOrSlug(idOrSlug);
  }
}
