import Link from 'next/link'
import { api } from './lib/api'

export default async function Page() {
  let items = []
  let reservations = []
  let movements = []

  try {
    items = await api('/items')
    reservations = await api('/reservations')
    movements = await api('/movements')
  } catch (e) {
    // API might be down during first load
  }

  return (
    <main className="main">
      <div className="hero">
        <div className="hero-panel">
          <h1 className="title">Operaci?n limpia, stock ?nico.</h1>
          <p className="subtitle">
            GoPack centraliza inventario, reservas y movimientos. Sin inventarios paralelos,
            sin promesas falsas y con trazabilidad diaria.
          </p>
          <div className="hero-cta">
            <Link className="btn primary" href="/dashboard">Entrar al dashboard</Link>
            <Link className="btn" href="/inventory">Ver stock</Link>
          </div>
        </div>
        <div className="hero-panel">
          <div className="section-title">Estado operativo</div>
          <div className="stat-grid">
            <div className="card">
              <div className="kpi">
                <span className="label">Items cargados</span>
                <span className="value">{items.length}</span>
              </div>
            </div>
            <div className="card">
              <div className="kpi">
                <span className="label">Reservas</span>
                <span className="value">{reservations.length}</span>
              </div>
            </div>
            <div className="card">
              <div className="kpi">
                <span className="label">Movimientos</span>
                <span className="value">{movements.length}</span>
              </div>
            </div>
            <div className="card">
              <div className="kpi">
                <span className="label">API status</span>
                <span className="value">{items.length ? 'OK' : '?'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
