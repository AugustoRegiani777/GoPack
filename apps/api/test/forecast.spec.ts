import { DateTime, Settings } from 'luxon'
import { computeForecast } from '../src/utils/forecast'

describe('computeForecast', () => {
  const originalNow = Settings.now

  beforeAll(() => {
    Settings.now = () => new Date('2026-02-10T08:00:00Z').valueOf()
  })

  afterAll(() => {
    Settings.now = originalNow
  })

  it('builds progressive buy plan from reservations only', async () => {
    const prisma = {
      item: {
        findMany: async () => [{ id: 'item1', name: 'Paddle surf 1pax' }],
      },
      stockBalance: {
        findMany: async () => [],
      },
      movement: {
        findMany: async () => [],
      },
      reservation: {
        findMany: async () => [
          {
            id: 'r1',
            status: 'CONFIRMED',
            startDate: new Date('2026-02-12T09:00:00Z'),
            endDate: new Date('2026-02-12T20:00:00Z'),
            items: [{ itemId: 'item1', qty: 3 }],
          },
          {
            id: 'r2',
            status: 'PENDING',
            startDate: new Date('2026-02-15T09:00:00Z'),
            endDate: new Date('2026-02-15T20:00:00Z'),
            items: [{ itemId: 'item1', qty: 5 }],
          },
        ],
      },
      location: {
        findFirst: async () => ({ id: 'loc1', name: 'Deposito' }),
      },
    }

    const result = await computeForecast(prisma, { days: 14, includePending: true, useStock: false })
    const item = result.items.find((it) => it.itemId === 'item1')
    expect(item).toBeTruthy()

    const day12 = item?.days.find((d) => d.date === '2026-02-12')
    const day15 = item?.days.find((d) => d.date === '2026-02-15')

    expect(day12?.buyQty).toBe(3)
    expect(day12?.cumulativeNeed).toBe(3)
    expect(day15?.buyQty).toBe(2)
    expect(day15?.cumulativeNeed).toBe(5)
  })
})
