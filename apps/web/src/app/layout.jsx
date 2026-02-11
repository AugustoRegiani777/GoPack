import './globals.css'
import { Fraunces, Space_Grotesk } from 'next/font/google'

const fraunces = Fraunces({ subsets: ['latin'] })
const space = Space_Grotesk({ subsets: ['latin'] })

export const metadata = {
  title: 'GoPack Ops',
  description: 'Dashboard operativo para stock, reservas y movimientos.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${fraunces.className} ${space.className}`}>
      <body>{children}</body>
    </html>
  )
}
