import { api } from '../../lib/api'

function buildTenureTable(movements, reservations) {
  const rows = {}
  const resById = new Map((reservations || []).map((r) => [r.id, r]))
  const resByName = new Map()
  for (const r of reservations || []) {
    if (r.customerName) resByName.set(r.customerName, r)
  }

  for (const m of movements) {
    if (!m.tenureType || m.tenureType === 'GOPACK') continue
    if (m.reason !== 'RESERVATION_OUT' && m.reason !== 'RESERVATION_RETURN') continue

    let refLabel = m.tenureRef || ''
    let displayLabel = m.tenureType
    let resId = null

    if (m.tenureType === 'CLIENTE') {
      displayLabel = refLabel || 'Sin nombre'
      const res = resById.get(refLabel) || resByName.get(refLabel)
      if (res) {
        displayLabel = res.customerName || res.customerId || refLabel
        resId = res.id
      }
    }

    const holderKey = `${m.tenureType}::${displayLabel}`

    if (!rows[holderKey]) {
      rows[holderKey] = { ref: displayLabel, resId, tenureType: m.tenureType, counts: {}, total: 0 }
    }

    const itemName = m.item?.name || '?'
    if (rows[holderKey].counts[itemName] === undefined) {
      rows[holderKey].counts[itemName] = 0
    }

    const sign = m.reason === 'RESERVATION_RETURN' ? -1 : 1
    rows[holderKey].counts[itemName] += sign * m.qty
    rows[holderKey].total += sign * m.qty
  }

  return Object.values(rows)
}

function dateKeyMadrid(value) {
  if (!value) return null
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d)
}

function addDaysToKey(key, days) {
  if (!key) return null
  const [y, m, d] = key.split('-').map((v) => Number(v))
  const base = new Date(Date.UTC(y, m - 1, d))
  base.setUTCDate(base.getUTCDate() + days)
  return base.toISOString().slice(0, 10)
}

function isoToday() {
  return dateKeyMadrid(new Date())
}

function isoTomorrow() {
  return addDaysToKey(isoToday(), 1)
}

function dueDateFor(row, reservations = []) {
  if (row.tenureType !== 'CLIENTE') return null
  if (!row.resId) return null
  const res = reservations.find((r) => r.id === row.resId)
  return res ? dateKeyMadrid(res.endDate) : null
}

function sortByDueDate(a, b, reservations) {
  const da = dueDateFor(a, reservations)
  const db = dueDateFor(b, reservations)

  if (da && db) return new Date(da) - new Date(db)
  if (da && !db) return -1
  if (!da && db) return 1
  return a.ref.localeCompare(b.ref)
}

export default async function Page() {
  let stock = []
  let items = []
  let locations = []
  let movements = []
  let reservations = []
  let availability = []
  let forecast = null

  try {
    stock = await api('/stock')
    items = await api('/items')
    locations = await api('/locations')
    movements = await api('/movements')
    reservations = await api('/reservations')
    availability = await api('/stock/availability')
    forecast = await api('/stock/forecast?days=14&includePending=true&useStock=false')
  } catch (e) {}

  const depot = locations.find((l) => l.name === 'Deposito')
  const tenures = buildTenureTable(movements, reservations).sort((a, b) => sortByDueDate(a, b, reservations))
  const visibleTenures = tenures.filter((row) => row.total > 0)

  const deliveredTotals = {}
  for (const it of items) deliveredTotals[it.name] = 0
  for (const row of tenures) {
    for (const [name, qty] of Object.entries(row.counts)) {
      const val = qty > 0 ? qty : 0
      deliveredTotals[name] = (deliveredTotals[name] || 0) + val
    }
  }

  const todayKey = isoToday()
  const tomorrowKey = isoTomorrow()
  const incomingTomorrow = {}
  const outgoingTomorrow = {}

  for (const it of items) {
    incomingTomorrow[it.name] = 0
    outgoingTomorrow[it.name] = 0
  }

  for (const row of tenures) {
    const due = dueDateFor(row, reservations)
    if (due !== todayKey) continue
    for (const [name, qty] of Object.entries(row.counts)) {
      if (qty > 0) incomingTomorrow[name] += qty
    }
  }

  const deliveredReservationIds = new Set()
  for (const m of movements) {
    if (m.reason !== 'RESERVATION_OUT') continue
    if (m.tenureType !== 'CLIENTE') continue
    if (m.tenureRef) deliveredReservationIds.add(m.tenureRef)
  }

  for (const res of reservations) {
    const startKey = dateKeyMadrid(res.startDate)
    if (startKey !== tomorrowKey) continue
    if (res.status !== 'CONFIRMED') continue
    if (deliveredReservationIds.has(res.id)) continue
    for (const item of res.items || []) {
      const name = item.item?.name || '?'
      outgoingTomorrow[name] = (outgoingTomorrow[name] || 0) + item.qty
    }
  }

  const criticalThreshold = 5
  const criticalItems = (availability || [])
    .filter((row) => row.availableQty <= criticalThreshold)
    .sort((a, b) => a.availableQty - b.availableQty)

  const purchasePlanByItem = (forecast?.items || []).map((item) => {
    const steps = (item.days || [])
      .filter((d) => d.buyQty > 0)
      .map((d) => ({
        buyQty: d.buyQty,
        totalNeed: d.cumulativeNeed,
        date: d.date,
        buyBy: d.buyBy,
      }))
    return {
      itemId: item.itemId,
      name: item.name,
      totalOwned: item.totalOwnedRaw ?? item.totalOwned,
      steps,
    }
  })

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="title">Dashboard Operativo</h1>
          <div className="subtitle">Disponible real + tenencias activas.</div>
        </div>
        <button className="btn primary">Registrar movimiento</button>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="section-title">Disponible (Deposito)</div>
          <table className="table table-center">
            <thead>
              <tr>
                <th>Item</th>
                <th>Stock total</th>
                <th>Stock entregado</th>
                <th>Stock actual</th>
                <th>Entradas hoy</th>
                <th>Salidas manana</th>
                <th>Manana estimado</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => {
                const row = depot ? stock.find((s) => s.itemId === it.id && s.locationId === depot.id) : null
                const today = row ? row.quantity : 0
                const delivered = deliveredTotals[it.name] || 0
                const total = today + delivered
                const inc = incomingTomorrow[it.name] || 0
                const out = outgoingTomorrow[it.name] || 0
                const tomorrow = today + inc - out
                return (
                  <tr key={it.id}>
                    <td>{it.name}</td>
                    <td>{total}</td>
                    <td>{delivered}</td>
                    <td>{today}</td>
                    <td>{inc > 0 ? `+${inc}` : 0}</td>
                    <td>{out > 0 ? `-${out}` : 0}</td>
                    <td>{tomorrow}</td>
                  </tr>
                )
              })}
              {!items.length && (
                <tr><td colSpan="7">Sin items</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="section-title">Tenencias activas (vencimiento)</div>
          <div className="tenure-list">
            {visibleTenures.map((row, idx) => {
              const due = dueDateFor(row, reservations)
              return (
                <details className="tenure-item" key={idx}>
                  <summary>
                    <span className="tenure-name">{row.ref || '?'}</span>
                    <span className={due ? 'tenure-due' : 'tenure-due muted'}>
                      {due ? `Devuelve: ${new Date(due).toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' })}` : 'Sin vencimiento'}
                    </span>
                    <span className="tenure-total">{row.total} items</span>
                  </summary>
                  <div className="tenure-chips">
                    {Object.entries(row.counts)
                      .filter(([, qty]) => qty > 0)
                      .map(([name, qty]) => (
                        <span className="chip" key={name}>{name}: {qty}</span>
                      ))}
                    {!Object.entries(row.counts).filter(([, qty]) => qty > 0).length && (
                      <span className="chip">Sin items</span>
                    )}
                  </div>
                </details>
              )
            })}
            {!visibleTenures.length && (
              <div className="card">Sin tenencias registradas</div>
            )}
          </div>
        </div>
      </div>

      <div style={{ height: 16 }} />

      <div className="card">
        <div className="section-title">Stock critico (disponible)</div>
        {criticalItems.length === 0 && (
          <div className="subtitle">Sin alertas criticas.</div>
        )}
        {criticalItems.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Disponible</th>
              </tr>
            </thead>
            <tbody>
              {criticalItems.map((row) => (
                <tr key={row.itemId}>
                  <td>{row.name}</td>
                  <td>
                    <span className={row.availableQty <= 2 ? 'badge danger' : 'badge warn'}>
                      {row.availableQty}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div style={{ height: 16 }} />

      <div className="card">
        <div className="section-title">Prevision de stock (14 dias, base reservas)</div>
        {!forecast?.summary?.length && (
          <div className="subtitle">Sin faltantes previstos.</div>
        )}
        {forecast?.summary?.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Faltante max</th>
                <th>Fecha</th>
                <th>Comprar antes</th>
              </tr>
            </thead>
            <tbody>
              {forecast.summary.map((row) => (
                <tr key={row.itemId}>
                  <td>{row.name}</td>
                  <td>{row.maxDeficit}</td>
                  <td>{row.date ? new Date(row.date).toLocaleDateString('es-ES') : '-'}</td>
                  <td>{row.buyBy ? new Date(row.buyBy).toLocaleDateString('es-ES') : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div style={{ height: 16 }} />

      <div className="card">
        <div className="section-title">Plan de compras escalonado (14 dias)</div>
        {!purchasePlanByItem.length && (
          <div className="subtitle">Sin compras sugeridas.</div>
        )}
        {purchasePlanByItem.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Stock actual</th>
                <th>Plan escalonado</th>
              </tr>
            </thead>
            <tbody>
              {purchasePlanByItem.map((row) => (
                <tr key={row.itemId}>
                  <td>{row.name}</td>
                  <td>{row.totalOwned}</td>
                  <td>
                    {row.steps.length === 0 && <span className="subtitle">Sin compras</span>}
                    {row.steps.length > 0 && (
                      <div>
                        {row.steps.map((step, idx) => (
                          <div key={`${row.itemId}-${step.date}-${idx}`} style={{ marginBottom: 6 }}>
                            Comprar {step.buyQty} antes del {step.buyBy ? new Date(step.buyBy).toLocaleDateString('es-ES') : '-'}
                            {' '}para cubrir el {step.date ? new Date(step.date).toLocaleDateString('es-ES') : '-'}
                            {' '}(total requerido: {step.totalNeed})
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div style={{ height: 16 }} />

      <div className="card">
        <div className="section-title">Reservas recientes</div>
        <table className="table">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Canal</th>
              <th>Estado</th>
              <th>Rango</th>
              <th>Ingreso</th>
            </tr>
          </thead>
          <tbody>
            {[...reservations]
              .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
              .slice(0, 5)
              .map((r) => (
              <tr key={r.id}>
                <td>{r.customerName || r.customerId || '?'}</td>
                <td>{r.channel}</td>
                <td><span className="badge ok">{r.status}</span></td>
                <td>{new Date(r.startDate).toLocaleDateString()} - {new Date(r.endDate).toLocaleDateString()}</td>
                <td>{new Date(r.createdAt).toLocaleDateString()} {new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
              </tr>
            ))}
            {!reservations.length && (
              <tr><td colSpan="5">Sin reservas</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
