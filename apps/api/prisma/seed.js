import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const locations = [
    { name: 'Deposito', type: 'DEPOT', code: 'DEPOT' },
  ]

  const items = [
    { name: 'Sombrilla', unit: 'unidad' },
    { name: 'Paddle surf 1pax', unit: 'unidad' },
    { name: 'Paddle surf 2pax', unit: 'unidad' },
    { name: 'Snorkel', unit: 'unidad' },
    { name: 'Mochila hielo Medium', unit: 'unidad' },
    { name: 'Mochila hielo L', unit: 'unidad' },
  ]

  // Clean seedable data to avoid duplicates
  await prisma.reconciliationItem.deleteMany()
  await prisma.reconciliation.deleteMany()
  await prisma.reservationItem.deleteMany()
  await prisma.reservation.deleteMany()
  await prisma.movement.deleteMany()
  await prisma.stockBalance.deleteMany()

  for (const loc of locations) {
    await prisma.location.upsert({
      where: { name: loc.name },
      update: loc,
      create: loc,
    })
  }

  for (const it of items) {
    await prisma.item.upsert({
      where: { name: it.name },
      update: it,
      create: it,
    })
  }

  const depot = await prisma.location.findFirst({ where: { name: 'Deposito' } })
  const allItems = await prisma.item.findMany()

  const byName = (name) => allItems.find((i) => i.name === name)

  // Stock final en deposito (despues de tenencias)
  const stockFinal = [
    { item: byName('Paddle surf 1pax'), qty: 2 },
    { item: byName('Snorkel'), qty: 4 },
    { item: byName('Sombrilla'), qty: 16 },
    { item: byName('Mochila hielo Medium'), qty: 16 },
    { item: byName('Paddle surf 2pax'), qty: 0 },
    { item: byName('Mochila hielo L'), qty: 0 },
  ]

  for (const s of stockFinal) {
    if (!s.item) continue
    await prisma.stockBalance.upsert({
      where: { itemId_locationId: { itemId: s.item.id, locationId: depot.id } },
      update: { quantity: s.qty, reservedQty: 0 },
      create: { itemId: s.item.id, locationId: depot.id, quantity: s.qty, reservedQty: 0 },
    })
  }

  // Tenencias actuales (movimientos de salida desde deposito)
  const movements = [
    // GoBondi1
    { who: 'GoBondi01', tenureType: 'GOBONDI1', items: [
      { name: 'Sombrilla', qty: 10 },
      { name: 'Mochila hielo Medium', qty: 10 },
      { name: 'Paddle surf 1pax', qty: 4 },
      { name: 'Snorkel', qty: 18 },
    ]},
    // GoFurgo Vans (tenencia fija)
    { who: 'GoFurgo Van01', tenureType: 'GOFURGO_VAN01', items: [
      { name: 'Sombrilla', qty: 4 },
      { name: 'Paddle surf 1pax', qty: 2 },
      { name: 'Snorkel', qty: 8 },
    ]},
    { who: 'GoFurgo Van02', tenureType: 'GOFURGO_VAN02', items: [
      { name: 'Sombrilla', qty: 4 },
      { name: 'Paddle surf 1pax', qty: 2 },
      { name: 'Snorkel', qty: 8 },
    ]},
    { who: 'GoFurgo Van03', tenureType: 'GOFURGO_VAN03', items: [
      { name: 'Sombrilla', qty: 4 },
      { name: 'Paddle surf 1pax', qty: 2 },
      { name: 'Snorkel', qty: 8 },
    ]},
    { who: 'GoFurgo Van04', tenureType: 'GOFURGO_VAN04', items: [
      { name: 'Sombrilla', qty: 4 },
      { name: 'Paddle surf 1pax', qty: 2 },
      { name: 'Snorkel', qty: 8 },
    ]},
    { who: 'GoFurgo Van05', tenureType: 'GOFURGO_VAN05', items: [
      { name: 'Sombrilla', qty: 4 },
      { name: 'Paddle surf 1pax', qty: 2 },
      { name: 'Snorkel', qty: 8 },
    ]},
  ]

  for (const m of movements) {
    for (const it of m.items) {
      const item = byName(it.name)
      if (!item) continue
      await prisma.movement.create({
        data: {
          itemId: item.id,
          qty: it.qty,
          reason: 'RESERVATION_OUT',
          fromLocationId: depot.id,
          tenureType: m.tenureType,
          tenureRef: m.who,
          note: 'Seed tenencia',
        },
      })
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
