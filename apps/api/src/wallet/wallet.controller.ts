import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { WalletService } from './wallet.service';

@ApiTags('Customer Wallet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.CUSTOMER)
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get authenticated customer wallet summary from verified DB records' })
  async getSummary(@CurrentUser() user: any) {
    return this.walletService.getSummary(user.id);
  }

  @Get('transactions')
  @ApiOperation({ summary: 'List authenticated customer payment and refund transactions' })
  async getTransactions(
    @CurrentUser() user: any,
    @Query('search') search?: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.walletService.getTransactions(user.id, {
      search,
      type,
      status,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  @Get('refunds')
  @ApiOperation({ summary: 'List authenticated customer refund records' })
  async getRefunds(@CurrentUser() user: any) {
    return this.walletService.getRefunds(user.id);
  }

  @Get('rewards')
  @ApiOperation({ summary: 'Get authenticated customer reward points and history' })
  async getRewards(@CurrentUser() user: any) {
    return this.walletService.getRewards(user.id);
  }
}
