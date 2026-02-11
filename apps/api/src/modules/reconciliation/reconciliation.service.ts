import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { CreateReconciliationDto } from './reconciliation.dto'

@Injectable()
export class ReconciliationService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.reconciliation.findMany({
      include: { items: true },
      orderBy: { date: 'desc' },
    })
  }

  async create(dto: CreateReconciliationDto) {
    return this.prisma.$transaction(async (tx) => {
      const rec = await tx.reconciliation.create({
        data: {
          date: new Date(dto.date),
          note: dto.note,
          items: {
            create: dto.items.map((it) => ({
              itemId: it.itemId,
              locationId: it.locationId,
              systemQty: it.systemQty,
              physicalQty: it.physicalQty,
              delta: it.physicalQty - it.systemQty,
            })),
          },
        },
        include: { items: true },
      })

      if (dto.applyAdjustments) {
        for (const it of dto.items) {
          const delta = it.physicalQty - it.systemQty
          if (delta === 0) continue
          await tx.stockBalance.upsert({
            where: { itemId_locationId: { itemId: it.itemId, locationId: it.locationId } },
            update: { quantity: { increment: delta } },
            create: { itemId: it.itemId, locationId: it.locationId, quantity: delta, reservedQty: 0 },
          })
          await tx.movement.create({
            data: {
              itemId: it.itemId,
              qty: Math.abs(delta),
              reason: 'ADJUSTMENT',
              fromLocationId: delta < 0 ? it.locationId : null,
              toLocationId: delta > 0 ? it.locationId : null,
              tenureType: 'GOPACK',
              tenureRef: rec.id,
              note: 'Reconciliation adjustment',
            },
          })
        }
      }

      return rec
    })
  }
}
