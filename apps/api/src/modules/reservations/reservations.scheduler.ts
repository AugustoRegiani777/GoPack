import { Injectable } from '@nestjs/common'
import { Cron } from '@nestjs/schedule'
import { ReservationsService } from './reservations.service'

@Injectable()
export class ReservationsScheduler {
  constructor(private readonly reservations: ReservationsService) {}

  // Cada 5 minutos intenta confirmar reservas cuyo inicio ya llego
  @Cron('*/5 * * * *')
  async handleConfirmDue() {
    await this.reservations.confirmDueReservations()
  }
}
