import './globals.css'
import { Manrope } from 'next/font/google'

const sans = Manrope({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-sans',
})

export const metadata = {
  title: 'GoPack | Reservas',
  description: 'Canal de ventas GoPack: reserva tu pack en minutos.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={sans.variable}>
      <body className="brand-body">
        {children}
      </body>
    </html>
  )
}
