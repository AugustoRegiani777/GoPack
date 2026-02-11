import { api } from '../../lib/api'
import MovementsForm from './MovementsForm'

export default async function Page() {
  let movements = []
  let items = []
  let locations = []
  let availability = []

  try {
    movements = await api('/movements')
    items = await api('/items')
    locations = await api('/locations')
    availability = await api('/stock/availability')
  } catch (e) {}

  const depot = locations.find((l) => l.name === 'Deposito')

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="title">Movimientos</h1>
          <div className="subtitle">Toda transferencia queda registrada o no existe.</div>
        </div>
      </div>

      <div className="grid-2">
        <MovementsForm items={items} availability={availability} depotId={depot?.id} />

        <div className="card">
          <div className="section-title">?ltimos movimientos</div>
          <table className="table">
            <thead>
              <tr>
                <th>?tem</th>
                <th>De</th>
                <th>A</th>
                <th>Cant.</th>
                <th>Motivo</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id}>
                  <td>{m.item?.name || '?'}</td>
                  <td>{m.fromLocation?.name || '?'}</td>
                  <td>{m.toLocation?.name || '?'}</td>
                  <td>{m.qty}</td>
                  <td><span className="badge">{m.reason}</span></td>
                </tr>
              ))}
              {!movements.length && (
                <tr><td colSpan="5">Sin movimientos</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
