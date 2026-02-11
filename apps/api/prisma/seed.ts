// Prisma seed (MVP)
// Locations: Deposito + GoFurgo Van01..Van06
// Items: base catalog
// Reservation config: 09:00-20:00 Europe/Madrid (handled at app layer)

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const locations = [
    { name: 'Deposito', type: 'DEPOT', code: 'DEPOT' },
    { name: 'GoFurgo Van01', type: 'VAN', code: 'VAN01' },
    { name: 'GoFurgo Van02', type: 'VAN', code: 'VAN02' },
    { name: 'GoFurgo Van03', type: 'VAN', code: 'VAN03' },
    { name: 'GoFurgo Van04', type: 'VAN', code: 'VAN04' },
    { name: 'GoFurgo Van05', type: 'VAN', code: 'VAN05' },
    { name: 'GoFurgo Van06', type: 'VAN', code: 'VAN06' },
  ]

  const items = [
    { name: 'Sombrilla', unit: 'unidad' },
    { name: 'Paddle surf 1pax', unit: 'unidad' },
    { name: 'Paddle surf 2pax', unit: 'unidad' },
    { name: 'Snorkel', unit: 'unidad' },
    { name: 'Mochila hielo Medium', unit: 'unidad' },
    { name: 'Mochila hielo L', unit: 'unidad' },
  ]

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
