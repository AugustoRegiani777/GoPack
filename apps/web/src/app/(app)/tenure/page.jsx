import { api } from '../../lib/api'
import TenureForm from './TenureForm'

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
      rows[holderKey] = { ref: displayLabel, resId, counts: {}, total: 0, tenureType: m.tenureType }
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

function dueDateFor(row, reservations) {
  if (row.tenureType !== 'CLIENTE') return null
  if (!row.resId) return null
  const res = reservations.find((r) => r.id === row.resId)
  return res ? res.endDate : null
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
  let movements = []
  let items = []
  let locations = []
  let reservations = []
  let availability = []

  try { movements = await api('/movements') } catch (e) {}
  try { items = await api('/items') } catch (e) {}
  try { locations = await api('/locations') } catch (e) {}
  try { reservations = await api('/reservations') } catch (e) {}
  try { availability = await api('/stock/availability') } catch (e) {}

  const depot = locations.find((l) => l.name === 'Deposito')
  const table = buildTenureTable(movements, reservations).sort((a, b) => sortByDueDate(a, b, reservations))
  const summaryRows = table.filter((row) => row.total > 0)
  const itemByName = new Map(items.map((it) => [it.name, it]))
  const clientTenures = table
    .filter((row) => row.tenureType === 'CLIENTE' && row.total > 0)
    .map((row) => {
      const pack = Object.entries(row.counts)
        .filter(([, qty]) => qty > 0)
        .map(([name, qty]) => ({
          itemId: itemByName.get(name)?.id || '',
          name,
          qty,
        }))
        .filter((p) => p.itemId)

      const res = row.resId ? reservations.find((r) => r.id === row.resId) : null
      return {
        ref: row.ref,
        resId: row.resId,
        dueDate: res?.endDate || null,
        items: pack,
        total: row.total,
      }
    })

  const vehicleCounts = {}
  for (const row of table) {
    if (row.tenureType === 'CLIENTE' || row.total <= 0) continue
    if (!vehicleCounts[row.tenureType]) vehicleCounts[row.tenureType] = {}
    for (const [name, qty] of Object.entries(row.counts)) {
      if (qty <= 0) continue
      vehicleCounts[row.tenureType][name] = (vehicleCounts[row.tenureType][name] || 0) + qty
    }
  }

  const vehicleTenures = {}
  for (const [key, counts] of Object.entries(vehicleCounts)) {
    const itemsPack = Object.entries(counts)
      .map(([name, qty]) => {
        const item = itemByName.get(name)
        if (!item) return null
        return { itemId: item.id, name, qty }
      })
      .filter(Boolean)
    vehicleTenures[key] = { items: itemsPack }
  }
  const reservationIds = new Set(reservations.map((r) => r.id))
  const assignedReservationIds = new Set()
  for (const m of movements) {
    if (m.reason !== 'RESERVATION_OUT') continue
    if (m.tenureType !== 'CLIENTE') continue
    if (m.tenureRef && reservationIds.has(m.tenureRef)) {
      assignedReservationIds.add(m.tenureRef)
    }
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="title">Tenencias</h1>
          <div className="subtitle">Entrega y devolucion de tenencias.</div>
        </div>
      </div>

      <div className="grid-2">
        <TenureForm
          items={items}
          availability={availability}
          depotId={depot?.id}
          reservations={reservations}
          assignedReservationIds={[...assignedReservationIds]}
          clientTenures={clientTenures}
          vehicleTenures={vehicleTenures}
        />

        <div className="card">
          <div className="section-title">Resumen por tenencia</div>
          <div className="tenure-list">
            {summaryRows.map((row, idx) => {
              const due = dueDateFor(row, reservations)
              return (
                <details className="tenure-item" key={idx}>
                  <summary>
                    <span className="tenure-name">{row.ref || '?'}</span>
                    <span className={due ? 'tenure-due' : 'tenure-due muted'}>
                      {due ? `Devuelve: ${new Date(due).toLocaleDateString('es-ES')}` : 'Sin vencimiento'}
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
            {!summaryRows.length && (
              <div className="card">Sin tenencias registradas</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

