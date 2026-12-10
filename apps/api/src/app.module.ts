import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CustomersModule } from './customers/customers.module';
import { PanditsModule } from './pandits/pandits.module';
import { CategoriesModule } from './categories/categories.module';
import { PujasModule } from './pujas/pujas.module';
import { AvailabilityModule } from './availability/availability.module';
import { BookingsModule } from './bookings/bookings.module';
import { PaymentsModule } from './payments/payments.module';
import { ProductsModule } from './products/products.module';
import { CartModule } from './cart/cart.module';
import { OrdersModule } from './orders/orders.module';
import { ReviewsModule } from './reviews/reviews.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SupportModule } from './support/support.module';
import { AdminModule } from './admin/admin.module';
import { MailModule } from './mail/mail.module';
import { CouponsModule } from './coupons/coupons.module';
import { HoroscopeModule } from './horoscope/horoscope.module';
import { WalletModule } from './wallet/wallet.module';
import { FeedModule } from './feed/feed.module';
import { SpiritualModule } from './spiritual/spiritual.module';
import { PanditDashboardModule } from './pandit-dashboard/pandit-dashboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
    PrismaModule,
    HealthModule,
    MailModule,
    AuthModule,
    UsersModule,
    CustomersModule,
    PanditsModule,
    CategoriesModule,
    PujasModule,
    AvailabilityModule,
    BookingsModule,
    PaymentsModule,
    ProductsModule,
    CartModule,
    OrdersModule,
    ReviewsModule,
    CouponsModule,
    NotificationsModule,
    SupportModule,
    AdminModule,
    HoroscopeModule,
    WalletModule,
    FeedModule,
    SpiritualModule,
    PanditDashboardModule,
  ],
})
export class AppModule {}
