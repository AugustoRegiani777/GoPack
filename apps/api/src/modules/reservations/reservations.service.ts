import { BadRequestException, Injectable } from '@nestjs/common'
import { DateTime } from 'luxon'
import { PrismaService } from '../../prisma/prisma.service'
import { CreateReservationDto, UpdateReservationDto } from './reservations.dto'
import { validateReservationWindow } from '../../utils/reservation-window'
import { computeAvailability } from '../../utils/availability'
import { ReservationsEventsService } from './reservations.events'

@Injectable()
export class ReservationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: ReservationsEventsService,
  ) {}

  list() {
    return this.prisma.reservation.findMany({
      include: { items: { include: { item: true } } },
      orderBy: [{ startDate: 'asc' }, { createdAt: 'asc' }],
    })
  }

  async create(dto: CreateReservationDto) {
    try {
      validateReservationWindow(dto.startDate, dto.endDate)
    } catch (e) {
      const message = e instanceof Error ? e.message : ''
      throw new BadRequestException(message || 'Rango de fechas invalido.')
    }
    const startDate = DateTime.fromISO(dto.startDate, { zone: 'Europe/Madrid' }).toUTC().toJSDate()
    const endDate = DateTime.fromISO(dto.endDate, { zone: 'Europe/Madrid' }).toUTC().toJSDate()
    const stockErrors: string[] = []

    const reservation = await this.prisma.$transaction(async (tx) => {
      let locationId = dto.locationId
      if (!locationId) {
        const depot = await tx.location.findFirst({ where: { name: 'Deposito' } })
        if (!depot) throw new Error('Deposito location not found')
        locationId = depot.id
      }

      const itemIds = [...new Set(dto.items.map((i) => i.itemId))]
      const itemMap = new Map()
      for (const it of await tx.item.findMany({ where: { id: { in: itemIds } } })) {
        itemMap.set(it.id, it.name)
      }

      const validationErrors: string[] = []

      if (itemMap.size !== itemIds.length) {
        const missing = itemIds.filter((id) => !itemMap.has(id))
        for (const id of missing) {
          validationErrors.push(`Item inexistente: ${id}.`)
        }
      }
      for (const it of dto.items) {
        const qty = Number(it.qty)
        if (!Number.isFinite(qty) || qty <= 0) {
          const name = itemMap.get(it.itemId) || it.itemId
          validationErrors.push(`Cantidad invalida para ${name}.`)
          continue
        }
      }

      if (validationErrors.length > 0) {
        throw new BadRequestException(validationErrors)
      }

      const availability = await computeAvailability(tx, {
        startDate: dto.startDate,
        endDate: dto.endDate,
      })
      const availabilityMap = new Map(availability.map((row) => [row.itemId, row.availableQty]))

      for (const it of dto.items) {
        const qty = Number(it.qty)
        const available = availabilityMap.get(it.itemId) ?? 0
        if (available < qty) {
          const name = itemMap.get(it.itemId) || it.itemId
          stockErrors.push(`Stock insuficiente: ${name}. Disponible ${available}, solicitado ${qty}.`)
        }
      }

      const status = 'PENDING'

      return tx.reservation.create({
        data: {
          customerId: dto.customerId,
          customerName: dto.customerName,
          channel: dto.channel,
          deliveryMode: dto.deliveryMode,
          startDate,
          endDate,
          locationId,
          status,
          items: {
            create: dto.items.map((it) => ({ itemId: it.itemId, qty: it.qty })),
          },
        },
        include: { items: true, location: true },
      })
    })
    const result = {
      ...reservation,
      warnings: stockErrors.length > 0 ? stockErrors : undefined,
    }
    this.events.emit('created', result)
    return result
  }
  async update(id: string, dto: UpdateReservationDto) {
    const warnings: string[] = []
    const reservation = await this.prisma.$transaction(async (tx) => {
      const current = await tx.reservation.findUnique({
        where: { id },
        include: { items: true },
      })
      if (!current) throw new Error('Reserva no encontrada')

      const delivered = await tx.movement.findFirst({
        where: { tenureRef: id, reason: 'RESERVATION_OUT' },
      })
      const isDelivered = Boolean(delivered)

      const itemsNext = dto.items ? dto.items.map((it) => ({ itemId: it.itemId, qty: Number(it.qty) })) : null

      if (itemsNext) {
        const itemIds = [...new Set(itemsNext.map((i) => i.itemId))]
        const itemMap = new Map()
        for (const it of await tx.item.findMany({ where: { id: { in: itemIds } } })) {
          itemMap.set(it.id, it.name)
        }

        if (itemMap.size !== itemIds.length) {
          const missing = itemIds.filter((itemId) => !itemMap.has(itemId))
          throw new BadRequestException(missing.map((itemId) => `Item inexistente: ${itemId}.`))
        }

        const invalid = itemsNext.filter((it) => !Number.isFinite(it.qty) || it.qty <= 0)
        if (invalid.length > 0) {
          throw new BadRequestException(invalid.map((it) => {
            const name = itemMap.get(it.itemId) || it.itemId
            return `Cantidad invalida para ${name}.`
          }))
        }
      }

      if (dto.endDate) {
        const startLocal = DateTime.fromJSDate(current.startDate, { zone: 'Europe/Madrid' })
        const startISO = `${startLocal.toISODate()}T09:00:00`
        try {
          validateReservationWindow(startISO, dto.endDate)
        } catch (e) {
          const message = e instanceof Error ? e.message : ''
          throw new BadRequestException(message || 'Rango de fechas invalido.')
        }
      }

      const itemsToCheck = itemsNext || current.items
      const shouldCheckAvailability =
        (dto.status === 'CONFIRMED' || current.status === 'CONFIRMED') && (dto.endDate || itemsNext || dto.status === 'CONFIRMED')

      if (shouldCheckAvailability) {
        const startLocal = DateTime.fromJSDate(current.startDate, { zone: 'Europe/Madrid' })
        const startISO = `${startLocal.toISODate()}T09:00:00`
        const endLocal = DateTime.fromJSDate(current.endDate, { zone: 'Europe/Madrid' })
        const endISO = dto.endDate || `${endLocal.toISODate()}T20:00:00`

        const availability = await computeAvailability(tx, {
          startDate: startISO,
          endDate: endISO,
          excludeReservationId: id,
        })
        const availabilityMap = new Map(availability.map((row) => [row.itemId, row.availableQty]))
        const errors: string[] = []
        for (const it of itemsToCheck) {
          const available = availabilityMap.get(it.itemId) ?? 0
          if (available < it.qty) {
            const item = await tx.item.findUnique({ where: { id: it.itemId } })
            const name = item?.name ?? it.itemId
            errors.push(`Stock insuficiente: ${name}. Disponible ${available}, solicitado ${it.qty}.`)
          }
        }
        if (errors.length > 0) {
          if (dto.force) warnings.push(...errors)
          else throw new BadRequestException(errors)
        }
      }

      if (dto.status && dto.status !== current.status) {
        let locationId = current.locationId
        if (!locationId) {
          const depot = await tx.location.findFirst({ where: { name: 'Deposito' } })
          if (!depot) throw new Error('Deposito location not found')
          locationId = depot.id
        }

        if (dto.status === 'CONFIRMED') {
          if (isDelivered) {
            throw new BadRequestException('La reserva ya fue entregada.')
          }
          for (const it of itemsToCheck) {
            await tx.stockBalance.upsert({
              where: { itemId_locationId: { itemId: it.itemId, locationId } },
              update: { reservedQty: { increment: it.qty } },
              create: { itemId: it.itemId, locationId, quantity: 0, reservedQty: it.qty },
            })
          }
        }

        if (dto.status === 'CANCELLED' && current.status === 'CONFIRMED') {
          if (!isDelivered) {
            for (const it of current.items) {
              const stock = await tx.stockBalance.findUnique({
                where: { itemId_locationId: { itemId: it.itemId, locationId } },
              })
              const reserved = stock?.reservedQty ?? 0
              const nextReserved = Math.max(reserved - it.qty, 0)
              await tx.stockBalance.upsert({
                where: { itemId_locationId: { itemId: it.itemId, locationId } },
                update: { reservedQty: nextReserved },
                create: { itemId: it.itemId, locationId, quantity: 0, reservedQty: 0 },
              })
            }
          }
        }
      }

      if (itemsNext && current.status === 'CONFIRMED' && !isDelivered) {
        let locationId = current.locationId
        if (!locationId) {
          const depot = await tx.location.findFirst({ where: { name: 'Deposito' } })
          if (!depot) throw new Error('Deposito location not found')
          locationId = depot.id
        }

        const currentMap = new Map(current.items.map((it) => [it.itemId, it.qty]))
        for (const next of itemsNext) {
          const prevQty = currentMap.get(next.itemId) || 0
          const delta = next.qty - prevQty
          if (delta === 0) continue
          const stock = await tx.stockBalance.findUnique({
            where: { itemId_locationId: { itemId: next.itemId, locationId } },
          })
          const reserved = stock?.reservedQty ?? 0
          const nextReserved = Math.max(reserved + delta, 0)
          await tx.stockBalance.upsert({
            where: { itemId_locationId: { itemId: next.itemId, locationId } },
            update: { reservedQty: nextReserved },
            create: { itemId: next.itemId, locationId, quantity: 0, reservedQty: Math.max(delta, 0) },
          })
        }
      }

      return tx.reservation.update({
        where: { id },
        data: {
          endDate: dto.endDate ? DateTime.fromISO(dto.endDate, { zone: 'Europe/Madrid' }).toUTC().toJSDate() : undefined,
          status: dto.status ?? undefined,
          items: dto.items
            ? {
                deleteMany: {},
                create: dto.items.map((it) => ({ itemId: it.itemId, qty: it.qty })),
              }
            : undefined,
        },
      })
    })
    const result = warnings.length ? { ...reservation, warnings } : reservation
    this.events.emit('updated', result)
    return result
  }

  async confirmDueReservations() {
    const now = DateTime.now().setZone('Europe/Madrid')
    const startOfDay = now.startOf('day').toUTC().toJSDate()
    const endOfDay = now.endOf('day').toUTC().toJSDate()

    const due = await this.prisma.reservation.findMany({
      where: {
        status: 'PENDING',
        startDate: { lte: endOfDay },
      },
      include: { items: true },
      orderBy: { createdAt: 'asc' },
    })

    for (const res of due) {
      await this.prisma.$transaction(async (tx) => {
        let locationId = res.locationId
        if (!locationId) {
          const depot = await tx.location.findFirst({ where: { name: 'Deposito' } })
          if (!depot) return
          locationId = depot.id
        }

        const availability = await computeAvailability(tx, {
          startDate: DateTime.fromJSDate(res.startDate, { zone: 'Europe/Madrid' }).toISO() || '',
          endDate: DateTime.fromJSDate(res.endDate, { zone: 'Europe/Madrid' }).toISO() || '',
          excludeReservationId: res.id,
        })
        const availabilityMap = new Map(availability.map((row) => [row.itemId, row.availableQty]))

        let canConfirm = true
        for (const it of res.items) {
          const available = availabilityMap.get(it.itemId) ?? 0
          if (available < it.qty) {
            canConfirm = false
            break
          }
        }

        if (!canConfirm) return

        for (const it of res.items) {
          await tx.stockBalance.upsert({
            where: { itemId_locationId: { itemId: it.itemId, locationId } },
            update: { reservedQty: { increment: it.qty } },
            create: { itemId: it.itemId, locationId, quantity: 0, reservedQty: it.qty },
          })
        }

        const updated = await tx.reservation.update({
          where: { id: res.id },
          data: { status: 'CONFIRMED' },
        })
        this.events.emit('updated', updated)
      })
    }
  }
}



