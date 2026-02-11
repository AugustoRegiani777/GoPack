import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { UpsertStockDto } from './stock.dto'
import { computeAvailability } from '../../utils/availability'
import { computeForecast } from '../../utils/forecast'

@Injectable()
export class StockService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.stockBalance.findMany({
      include: { item: true, location: true },
      orderBy: [{ locationId: 'asc' }, { itemId: 'asc' }],
    })
  }

  async availability(opts?: { startDate?: string; endDate?: string; excludeReservationId?: string; includePending?: boolean }) {
    return computeAvailability(this.prisma, opts)
  }

  async forecast(opts?: { days?: number; includePending?: boolean; useStock?: boolean }) {
    return computeForecast(this.prisma, opts)
  }

  upsert(dto: UpsertStockDto) {
    return this.prisma.stockBalance.upsert({
      where: { itemId_locationId: { itemId: dto.itemId, locationId: dto.locationId } },
      update: { quantity: dto.quantity, reservedQty: dto.reservedQty },
      create: { itemId: dto.itemId, locationId: dto.locationId, quantity: dto.quantity, reservedQty: dto.reservedQty },
    })
  }
}
