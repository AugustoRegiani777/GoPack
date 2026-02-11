import { api } from '../../lib/api'
import ReservationsForm from './ReservationsForm'
import ReservationsTable from './ReservationsTable'

export default async function Page() {
  let reservations = []
  let items = []
  let availability = []
  let movements = []

  try {
    reservations = await api('/reservations')
  } catch (e) {}

  try {
    items = await api('/items')
  } catch (e) {}

  try {
    availability = await api('/stock/availability')
  } catch (e) {}

  try {
    movements = await api('/movements')
  } catch (e) {}

  const deliveredReservationIds = new Set()
  for (const m of movements) {
    if (m.reason !== 'RESERVATION_OUT') continue
    if (m.tenureType !== 'CLIENTE') continue
    if (m.tenureRef) deliveredReservationIds.add(m.tenureRef)
  }

  const visibleReservations = reservations.filter((r) => !deliveredReservationIds.has(r.id))

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="title">Reservas</h1>
          <div className="subtitle">Rango diario 09:00 - 20:00 (Europe/Madrid).</div>
          <div className="subtitle">Las reservas se confirman automaticamente al inicio si hay stock.</div>
        </div>
      </div>

      <div className="grid-2">
        <ReservationsForm items={items} availability={availability} />

        <div className="card">
          <div className="section-title">Reservas registradas</div>
          <ReservationsTable initial={visibleReservations} />
        </div>
      </div>
    </div>
  )
}
