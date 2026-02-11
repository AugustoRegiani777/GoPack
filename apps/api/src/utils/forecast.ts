import { DateTime } from 'luxon'
import { PrismaService } from '../prisma/prisma.service'

type ForecastOptions = {
  days?: number
  includePending?: boolean
  useStock?: boolean
}

type ForecastDay = {
  date: string
  confirmedQty: number
  pendingQty: number
  reservedQty: number
  availableQty: number
  deficitQty: number
  cumulativeNeed: number
  buyQty: number
  buyBy?: string
}

type ForecastItem = {
  itemId: string
  name: string
  totalOwnedRaw: number
  totalOwned: number
  days: ForecastDay[]
  maxDeficit: number
  maxDeficitDate?: string
  buyBy?: string
}

const TZ = 'Europe/Madrid'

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

const addDays = (key: string, days: number) => {
  const [y, m, d] = key.split('-').map((v) => Number(v))
  const base = DateTime.fromObject({ year: y, month: m, day: d }, { zone: TZ }).plus({ days })
  return base.toISODate()
}

export async function computeForecast(
  prisma: PrismaService | any,
  opts: ForecastOptions = {}
) {
  const days = Math.max(1, Math.min(opts.days || 14, 60))
  const includePending = opts.includePending !== false
  const useStock = opts.useStock === true
  const start = DateTime.now().setZone(TZ).startOf('day')
  const end = start.plus({ days: days - 1 }).startOf('day')

  const depot = await prisma.location.findFirst({ where: { name: 'Deposito' } })
  if (!depot) {
    return { startDate: start.toISODate(), endDate: end.toISODate(), days: [], items: [], summary: [] }
  }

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

  const reservationStatuses = includePending ? ['CONFIRMED', 'PENDING'] : ['CONFIRMED']
  const reservations = await prisma.reservation.findMany({
    where: {
      status: { in: reservationStatuses },
      startDate: { lte: end.toUTC().toJSDate() },
      endDate: { gte: start.toUTC().toJSDate() },
    },
    include: { items: true },
  })

  const { dates, index } = buildDateIndex(start, end)

  const byItemConfirmed: Record<string, number[]> = {}
  const byItemPending: Record<string, number[]> = {}
  const ensureArr = (map: Record<string, number[]>, itemId: string) => {
    if (!map[itemId]) map[itemId] = Array(dates.length).fill(0)
    return map[itemId]
  }

  for (const res of reservations) {
    const resStart = DateTime.fromJSDate(res.startDate, { zone: TZ }).startOf('day')
    const resEnd = DateTime.fromJSDate(res.endDate, { zone: TZ }).startOf('day')
    const overlapFrom = resStart > start ? resStart : start
    const overlapTo = resEnd < end ? resEnd : end
    if (overlapTo < overlapFrom) continue

    const startIdx = index.get(overlapFrom.toISODate() || '')
    const endIdx = index.get(overlapTo.toISODate() || '')
    if (startIdx === undefined || endIdx === undefined) continue

    for (const it of res.items) {
      const target = res.status === 'PENDING' ? byItemPending : byItemConfirmed
      const arr = ensureArr(target, it.itemId)
      for (let i = startIdx; i <= endIdx; i += 1) {
        arr[i] += it.qty
      }
    }
  }

  const deliveredMap: Record<string, number> = {}
  for (const m of movements) {
    const sign = m.reason === 'RESERVATION_RETURN' ? -1 : 1
    deliveredMap[m.itemId] = (deliveredMap[m.itemId] || 0) + sign * m.qty
  }

  const itemsForecast: ForecastItem[] = items.map((it: { id: string; name: string }) => {
    const bal = balances.find((b: { itemId: string }) => b.itemId === it.id)
    const quantity = bal?.quantity ?? 0
    const deliveredQty = deliveredMap[it.id] ?? 0
    const totalOwnedRaw = quantity + deliveredQty
    const totalOwned = useStock ? totalOwnedRaw : 0
    const confirmedArr = byItemConfirmed[it.id] || Array(dates.length).fill(0)
    const pendingArr = byItemPending[it.id] || Array(dates.length).fill(0)

    let maxDeficit = 0
    let maxDeficitDate: string | undefined
    let cumulativeNeed = 0
    const dayRows: ForecastDay[] = dates.map((date, idx) => {
      const confirmedQty = confirmedArr[idx] || 0
      const pendingQty = pendingArr[idx] || 0
      const reservedQty = confirmedQty + pendingQty
      const availableQty = totalOwned - reservedQty
      const deficitQty = availableQty < 0 ? Math.abs(availableQty) : 0
      const nextNeed = Math.max(cumulativeNeed, deficitQty)
      const buyQty = Math.max(0, nextNeed - cumulativeNeed)
      cumulativeNeed = nextNeed
      if (deficitQty > maxDeficit) {
        maxDeficit = deficitQty
        maxDeficitDate = date
      }
      return {
        date,
        confirmedQty,
        pendingQty,
        reservedQty,
        availableQty,
        deficitQty,
        cumulativeNeed,
        buyQty,
        buyBy: buyQty > 0 ? addDays(date, -1) || undefined : undefined,
      }
    })

    return {
      itemId: it.id,
      name: it.name,
      totalOwnedRaw,
      totalOwned,
      days: dayRows,
      maxDeficit,
      maxDeficitDate,
      buyBy: maxDeficitDate ? addDays(maxDeficitDate, -1) || undefined : undefined,
    }
  })

  const summary = itemsForecast
    .filter((it) => it.maxDeficit > 0)
    .map((it) => ({
      itemId: it.itemId,
      name: it.name,
      maxDeficit: it.maxDeficit,
      date: it.maxDeficitDate,
      buyBy: it.buyBy,
    }))
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))

  return {
    startDate: start.toISODate(),
    endDate: end.toISODate(),
    days: dates,
    items: itemsForecast,
    summary,
  }
}
