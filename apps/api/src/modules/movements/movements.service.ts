import { BadRequestException, Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { CreateMovementDto } from './movements.dto'

@Injectable()
export class MovementsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.movement.findMany({
      include: { item: true, fromLocation: true, toLocation: true },
      orderBy: { createdAt: 'desc' },
    })
  }

  async create(dto: CreateMovementDto) {
    if (!dto.fromLocationId && !dto.toLocationId) {
      throw new BadRequestException('Debe indicar origen o destino del movimiento.')
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.fromLocationId) {
        const stock = await tx.stockBalance.findUnique({
          where: { itemId_locationId: { itemId: dto.itemId, locationId: dto.fromLocationId } },
        })
        const current = stock?.quantity ?? 0
        if (current < dto.qty) {
          const item = await tx.item.findUnique({ where: { id: dto.itemId } })
          const name = item?.name ?? dto.itemId
          throw new BadRequestException(`Stock insuficiente: ${name}. Disponible ${current}, solicitado ${dto.qty}.`)
        }
        const updateData: any = { quantity: { decrement: dto.qty } }
        if (dto.reason === 'RESERVATION_OUT') {
          const reserved = stock?.reservedQty ?? 0
          updateData.reservedQty = Math.max(reserved - dto.qty, 0)
        }
        await tx.stockBalance.upsert({
          where: { itemId_locationId: { itemId: dto.itemId, locationId: dto.fromLocationId } },
          update: updateData,
          create: { itemId: dto.itemId, locationId: dto.fromLocationId, quantity: -dto.qty, reservedQty: 0 },
        })
      }

      if (dto.toLocationId) {
        await tx.stockBalance.upsert({
          where: { itemId_locationId: { itemId: dto.itemId, locationId: dto.toLocationId } },
          update: { quantity: { increment: dto.qty } },
          create: { itemId: dto.itemId, locationId: dto.toLocationId, quantity: dto.qty, reservedQty: 0 },
        })
      }

      return tx.movement.create({ data: dto })
    })
  }
}
