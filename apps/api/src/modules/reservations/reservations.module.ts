import { Module } from '@nestjs/common'
import { ReservationsController } from './reservations.controller'
import { ReservationsService } from './reservations.service'
import { ReservationsEventsService } from './reservations.events'
import { ReservationsScheduler } from './reservations.scheduler'

@Module({
  controllers: [ReservationsController],
  providers: [ReservationsService, ReservationsEventsService, ReservationsScheduler],
})
export class ReservationsModule {}
