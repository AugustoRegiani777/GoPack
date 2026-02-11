'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const nav = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/availability', label: 'Disponible' },
  { href: '/tenure', label: 'Tenencias' },
  { href: '/reservations', label: 'Reservas' },
  { href: '/moves', label: 'Movimientos' },
  { href: '/reconciliation', label: 'Cierre diario' },
]

export default function AppLayout({ children }) {
  const pathname = usePathname()
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="logo">GoPack Ops</div>
        <div className="pill">Stock ?nico</div>
        <nav className="nav">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={pathname === n.href ? 'active' : ''}>
              {n.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="main">{children}</main>
    </div>
  )
}
