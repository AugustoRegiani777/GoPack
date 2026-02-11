import { api } from '../../lib/api'
import ReconciliationForm from './ReconciliationForm'

export default async function Page() {
  let recs = []
  let items = []
  let stock = []
  let locations = []

  try {
    recs = await api('/reconciliation')
    items = await api('/items')
    stock = await api('/stock')
    locations = await api('/locations')
  } catch (e) {}
  const depot = locations.find((l) => l.name === 'Deposito')

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="title">Cierre diario</h1>
          <div className="subtitle">Conciliaci?n de stock f?sico vs sistema.</div>
        </div>
      </div>

      <div className="grid-2">
        <ReconciliationForm items={items} stock={stock} depotId={depot?.id} />

        <div className="card">
          <div className="section-title">Historial de cierres</div>
          <table className="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>?tems</th>
                <th>Delta</th>
              </tr>
            </thead>
            <tbody>
              {recs.map((r) => {
                const totalDelta = (r.items || []).reduce((sum, it) => sum + Math.abs(it.delta || 0), 0)
                return (
                  <tr key={r.id}>
                    <td>{new Date(r.date).toLocaleDateString()}</td>
                    <td>{r.items?.length || 0}</td>
                    <td>
                      <span className={totalDelta === 0 ? 'badge ok' : 'badge warn'}>
                        {totalDelta === 0 ? 'OK' : `±${totalDelta}`}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {!recs.length && (
                <tr><td colSpan="3">Sin cierres</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
