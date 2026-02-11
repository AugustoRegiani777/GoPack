import { DateTime } from 'luxon'
import { validateReservationWindow } from './reservation-window'
import { PrismaService } from '../prisma/prisma.service'

type AvailabilityOptions = {
  startDate?: string
  endDate?: string
  excludeReservationId?: string
  includePending?: boolean
}

type AvailabilityRow = {
  itemId: string
  name: string
  quantity: number
  deliveredQty: number
  totalQty: number
  reservedQty: number
  availableQty: number
}

const TZ = 'Europe/Madrid'

const normalizeDate = (value?: string, fallback?: DateTime, type: 'start' | 'end' = 'start') => {
  if (!value && fallback) return fallback
  if (!value) return null
  if (value.includes('T')) {
    return DateTime.fromISO(value, { zone: TZ })
  }
  const time = type === 'start' ? '09:00:00' : '20:00:00'
  return DateTime.fromISO(`${value}T${time}`, { zone: TZ })
}

const buildDateIndex = (start: DateTime, end: DateTime) => {
  const dates: string[] = []
  const index = new Map<string, number>()
  let cursor = start.startOf('day')
  const endDay = end.startOf('day')
  let i = 0
  while (cursor <= endDay) {
    const key = cursor.toISODate() || ''
    dates.push(key)
    index.set(key, i)
    i += 1
    cursor = cursor.plus({ days: 1 })
  }
  return { dates, index }
}

export async function computeAvailability(
  prisma: PrismaService | any,
  opts: AvailabilityOptions = {}
): Promise<AvailabilityRow[]> {
  const today = DateTime.now().setZone(TZ)
  const startDate = normalizeDate(opts.startDate, today.set({ hour: 9, minute: 0, second: 0, millisecond: 0 }), 'start')
  const endDate = normalizeDate(opts.endDate, today.set({ hour: 20, minute: 0, second: 0, millisecond: 0 }), 'end')

  if (!startDate || !endDate || !startDate.isValid || !endDate.isValid) {
    throw new Error('Invalid startDate or endDate')
  }

  validateReservationWindow(startDate.toISO() || '', endDate.toISO() || '')

  const startUtc = startDate.toUTC().toJSDate()
  const endUtc = endDate.toUTC().toJSDate()

  const depot = await prisma.location.findFirst({ where: { name: 'Deposito' } })
  if (!depot) return []

  const [items, balances, movements] = await Promise.all([
    prisma.item.findMany({ orderBy: { name: 'asc' } }),
    prisma.stockBalance.findMany({ where: { locationId: depot.id } }),
    prisma.movement.findMany({
      where: {
        OR: [{ reason: 'RESERVATION_OUT' }, { reason: 'RESERVATION_RETURN' }],
        NOT: { tenureType: 'GOPACK' },
      },
    }),
  ])

  const reservationStatuses = opts.includePending ? ['CONFIRMED', 'PENDING'] : ['CONFIRMED']
  const reservationWhere: any = {
    status: { in: reservationStatuses },
    startDate: { lt: endUtc },
    endDate: { gt: startUtc },
  }
  if (opts.excludeReservationId) {
    reservationWhere.id = { not: opts.excludeReservationId }
  }

  const reservations = await prisma.reservation.findMany({
    where: reservationWhere,
    include: { items: true },
  })

  const { dates, index } = buildDateIndex(startDate, endDate)
  const reservedByItem: Record<string, number[]> = {}
  const ensureItem = (itemId: string) => {
    if (!reservedByItem[itemId]) {
      reservedByItem[itemId] = Array(dates.length).fill(0)
    }
    return reservedByItem[itemId]
  }

  const overlapStart = (a: DateTime, b: DateTime) => (a > b ? a : b)
  const overlapEnd = (a: DateTime, b: DateTime) => (a < b ? a : b)

  for (const res of reservations) {
    const resStart = DateTime.fromJSDate(res.startDate, { zone: TZ }).startOf('day')
    const resEnd = DateTime.fromJSDate(res.endDate, { zone: TZ }).startOf('day')
    const overlapFrom = overlapStart(resStart, startDate.startOf('day'))
    const overlapTo = overlapEnd(resEnd, endDate.startOf('day'))
    if (overlapTo < overlapFrom) continue

    const startIdx = index.get(overlapFrom.toISODate() || '')
    const endIdx = index.get(overlapTo.toISODate() || '')
    if (startIdx === undefined || endIdx === undefined) continue

    for (const it of res.items) {
      const arr = ensureItem(it.itemId)
      for (let i = startIdx; i <= endIdx; i += 1) {
        arr[i] += it.qty
      }
    }
  }

  const linkedRefs = new Set<string>()
  for (const res of reservations) {
    linkedRefs.add(res.id)
    if (res.customerName) linkedRefs.add(res.customerName)
    if (res.customerId) linkedRefs.add(res.customerId)
  }

  const tenureGroups = new Map<string, { itemId: string; tenureRef: string; qty: number }>()
  for (const m of movements) {
    const key = `${m.tenureType || ''}::${m.tenureRef || ''}::${m.itemId}`
    const existing = tenureGroups.get(key)
    const sign = m.reason === 'RESERVATION_RETURN' ? -1 : 1
    const nextQty = (existing?.qty || 0) + sign * m.qty
    tenureGroups.set(key, {
      itemId: m.itemId,
      tenureRef: m.tenureRef || '',
      qty: nextQty,
    })
  }

  for (const group of tenureGroups.values()) {
    if (group.qty <= 0) continue
    if (group.tenureRef && linkedRefs.has(group.tenureRef)) continue
    const arr = ensureItem(group.itemId)
    for (let i = 0; i < arr.length; i += 1) {
      arr[i] += group.qty
    }
  }

  const deliveredMap: Record<string, number> = {}
  for (const m of movements) {
    const sign = m.reason === 'RESERVATION_RETURN' ? -1 : 1
    deliveredMap[m.itemId] = (deliveredMap[m.itemId] || 0) + sign * m.qty
  }

  return items.map((it: { id: string; name: string }) => {
    const bal = balances.find((b: { itemId: string }) => b.itemId === it.id)
    const quantity = bal?.quantity ?? 0
    const deliveredQty = deliveredMap[it.id] ?? 0
    const totalQty = quantity + deliveredQty
    const reserved = reservedByItem[it.id] || Array(dates.length).fill(0)
    const reservedMax = reserved.length ? Math.max(...reserved) : 0
    const availableQty = Math.max(totalQty - reservedMax, 0)
    return {
      itemId: it.id,
      name: it.name,
      quantity,
      deliveredQty,
      totalQty,
      reservedQty: reservedMax,
      availableQty,
    }
  })
}
