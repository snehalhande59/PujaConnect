import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Headers,
  Req,
  HttpCode,
  HttpStatus,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PaymentsService } from './payments.service';
import { CreatePaymentOrderDto, CashPaymentDto } from './dto/create-order.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('create-order')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Create Razorpay payment order for a booking' })
  @ApiResponse({ status: 200, description: 'Order created successfully' })
  async createPaymentOrder(@Body() dto: CreatePaymentOrderDto) {
    return this.paymentsService.createPaymentOrder(dto);
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify Razorpay payment signature and confirm booking' })
  @ApiResponse({ status: 200, description: 'Payment verified and booking confirmed' })
  async verifyPayment(@Body() dto: VerifyPaymentDto) {
    return this.paymentsService.verifyPayment(dto);
  }

  @Post('cash-after-puja')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirm booking with Cash After Puja payment option' })
  @ApiResponse({ status: 200, description: 'Booking confirmed with pending cash payment' })
  async confirmCashAfterPuja(@Body() dto: CashPaymentDto) {
    return this.paymentsService.confirmCashAfterPuja(dto);
  }

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Razorpay webhook callback endpoint' })
  async handleWebhook(
    @Body() body: any,
    @Headers('x-razorpay-signature') signature: string,
  ) {
    return this.paymentsService.handleWebhook(body, signature);
  }

  @Get('booking/:bookingId')
  @ApiOperation({ summary: 'Get payment status and records for a booking' })
  async getPaymentForBooking(@Param('bookingId') bookingId: string) {
    return this.paymentsService.getPaymentForBooking(bookingId);
  }

  // ── Shopping Order Razorpay Endpoints (Separate from Booking flow) ──

  @Post('orders/create-order')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Create Razorpay payment order for a shopping Order' })
  async createShoppingOrderPayment(
    @CurrentUser() user: any,
    @Body('orderId', ParseUUIDPipe) orderId: string,
  ) {
    return this.paymentsService.createShoppingOrderPayment(user.id, orderId);
  }

  @Post('orders/verify')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify Razorpay payment signature for a shopping Order' })
  async verifyShoppingOrderPayment(
    @CurrentUser() user: any,
    @Body()
    body: {
      orderId: string;
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    },
  ) {
    return this.paymentsService.verifyShoppingOrderPayment(user.id, body);
  }

  @Post('orders/webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Idempotent Razorpay webhook for shopping Order payments & refunds' })
  async handleShoppingOrderWebhook(
    @Body() body: any,
    @Headers('x-razorpay-signature') signature: string,
  ) {
    return this.paymentsService.handleShoppingOrderWebhook(body, signature);
  }

  @Post('orders/:orderId/refund')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin: Record or initiate full/partial refund for a shopping Order' })
  async refundShoppingOrder(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() body: { amount: number; reason?: string; razorpayRefundId?: string },
  ) {
    return this.paymentsService.refundShoppingOrder(orderId, body);
  }
}
