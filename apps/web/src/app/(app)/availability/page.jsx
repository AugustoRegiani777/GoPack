import { api } from '../../lib/api'

export default async function Page() {
  let stock = []
  let items = []
  let locations = []
  let movements = []

  try {
    stock = await api('/stock')
    items = await api('/items')
    locations = await api('/locations')
    movements = await api('/movements')
  } catch (e) {}

  const depot = locations.find((l) => l.name === 'Deposito')

  const VAN_KEYS = ['GOFURGO_VAN01', 'GOFURGO_VAN02', 'GOFURGO_VAN03', 'GOFURGO_VAN04', 'GOFURGO_VAN05']
  const VAN_LABELS = {
    GOFURGO_VAN01: 'GoFurgoVan1',
    GOFURGO_VAN02: 'GoFurgoVan2',
    GOFURGO_VAN03: 'GoFurgoVan3',
    GOFURGO_VAN04: 'GoFurgoVan4',
    GOFURGO_VAN05: 'GoFurgoVan5',
  }

  const tenureBreakdown = {}
  for (const m of movements || []) {
    if (!m.tenureType || m.tenureType === 'GOPACK') continue
    if (m.reason !== 'RESERVATION_OUT' && m.reason !== 'RESERVATION_RETURN') continue
    const sign = m.reason === 'RESERVATION_RETURN' ? -1 : 1
    const itemId = m.itemId
    if (!tenureBreakdown[itemId]) {
      tenureBreakdown[itemId] = { vans: {}, bondi: 0, clients: 0 }
    }

    if (m.tenureType === 'CLIENTE') {
      tenureBreakdown[itemId].clients += sign * m.qty
      continue
    }
    if (m.tenureType.startsWith('GOFURGO_VAN')) {
      tenureBreakdown[itemId].vans[m.tenureType] =
        (tenureBreakdown[itemId].vans[m.tenureType] || 0) + sign * m.qty
      continue
    }
    if (m.tenureType.startsWith('GOBONDI')) {
      tenureBreakdown[itemId].bondi += sign * m.qty
    }
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="title">Disponible</h1>
          <div className="subtitle">Stock real disponible en dep?sito.</div>
        </div>
        <button className="btn">Ajustar stock</button>
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>?tem</th>
              <th>Dep?sito</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const row = depot ? stock.find((s) => s.itemId === it.id && s.locationId === depot.id) : null
              const breakdown = tenureBreakdown[it.id] || { vans: {}, bondi: 0, clients: 0 }
              const vans = VAN_KEYS.map((key) => ({
                key,
                label: VAN_LABELS[key] || key,
                qty: Math.max(0, breakdown.vans[key] || 0),
              }))
              const bondiQty = Math.max(0, breakdown.bondi || 0)
              const clientQty = Math.max(0, breakdown.clients || 0)
              const hasTenures = [...vans.map((v) => v.qty), bondiQty, clientQty].some((q) => q > 0)
              return (
                <tr key={it.id}>
                  <td>
                    <details className="item-breakdown">
                      <summary>
                        <span>{it.name}</span>
                        <span className="item-breakdown-pill">Ver detalle</span>
                      </summary>
                      <div className="item-breakdown-grid">
                        {vans.map((v) => (
                          <span className="item-breakdown-chip" key={v.key}>
                            {v.label}: {v.qty}
                          </span>
                        ))}
                        <span className="item-breakdown-chip">GoBondi: {bondiQty}</span>
                        <span className="item-breakdown-chip">Clientes: {clientQty}</span>
                        {!hasTenures && (
                          <span className="item-breakdown-chip">Sin tenencias activas</span>
                        )}
                      </div>
                    </details>
                  </td>
                  <td>{row ? row.quantity : 0}</td>
                </tr>
              )
            })}
            {!items.length && (
              <tr><td colSpan="2">Sin ?tems</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
