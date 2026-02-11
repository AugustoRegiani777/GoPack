import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { ScheduleModule } from '@nestjs/schedule'
import { PrismaModule } from './prisma/prisma.module'
import { ItemsModule } from './modules/items/items.module'
import { LocationsModule } from './modules/locations/locations.module'
import { StockModule } from './modules/stock/stock.module'
import { ReservationsModule } from './modules/reservations/reservations.module'
import { MovementsModule } from './modules/movements/movements.module'
import { ReconciliationModule } from './modules/reconciliation/reconciliation.module'
import { AuthMiddleware } from './common/auth.middleware'
import { envSchema } from './config/validation'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
    ScheduleModule.forRoot(),
    PrismaModule,
    ItemsModule,
    LocationsModule,
    StockModule,
    ReservationsModule,
    MovementsModule,
    ReconciliationModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AuthMiddleware).forRoutes('*')
  }
}
