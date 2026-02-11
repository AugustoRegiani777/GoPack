'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { post } from '../../lib/clientApi'

export default function ReconciliationForm({ items, stock, depotId }) {
  const router = useRouter()
  const systemMap = useMemo(() => {
    const map = {}
    for (const row of stock || []) {
      if (row.locationId !== depotId) continue
      map[row.itemId] = row.quantity ?? 0
    }
    return map
  }, [stock, depotId])

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [applyAdjustments, setApplyAdjustments] = useState(true)
  const [rows, setRows] = useState(
    (items || []).map((it) => ({
      itemId: it.id,
      name: it.name,
      systemQty: systemMap[it.id] ?? 0,
      physicalQty: systemMap[it.id] ?? 0,
    }))
  )
  const [status, setStatus] = useState('')
  const [statusType, setStatusType] = useState('info')

  const updatePhysical = (itemId, value) => {
    setRows((prev) =>
      prev.map((r) =>
        r.itemId === itemId ? { ...r, physicalQty: value === '' ? '' : Number(value) } : r
      )
    )
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!depotId) {
      setStatus('No se encontro el Deposito.')
      setStatusType('error')
      return
    }
    if (!date) {
      setStatus('Selecciona una fecha.')
      setStatusType('error')
      return
    }
    const invalid = rows.filter((r) => r.physicalQty === '' || Number.isNaN(Number(r.physicalQty)))
    if (invalid.length) {
      setStatus('Completa las cantidades fisicas antes de guardar.')
      setStatusType('error')
      return
    }
    setStatus('Enviando...')
    setStatusType('info')
    try {
      await post('/reconciliation', {
        date: `${date}T00:00:00`,
        applyAdjustments,
        items: rows.map((r) => ({
          itemId: r.itemId,
          locationId: depotId,
          systemQty: Number(r.systemQty),
          physicalQty: Number(r.physicalQty),
        })),
      })
      setStatus('Cierre registrado.')
      setStatusType('success')
      router.refresh()
    } catch (e) {
      setStatus(e.message || 'Error')
      setStatusType('error')
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <div className="section-title">Nuevo cierre</div>
      <div className="grid-2">
        <label>
          Fecha
          <input className="btn" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          Aplicar ajustes al stock
          <select className="btn" value={applyAdjustments ? 'yes' : 'no'} onChange={(e) => setApplyAdjustments(e.target.value === 'yes')}>
            <option value="yes">Si</option>
            <option value="no">No</option>
          </select>
        </label>
      </div>

      <div style={{ height: 12 }} />

      <table className="table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Stock sistema</th>
            <th>Stock fisico</th>
            <th>Delta</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const systemQty = Number(r.systemQty) || 0
            const physicalQty = Number(r.physicalQty) || 0
            const delta = physicalQty - systemQty
            return (
              <tr key={r.itemId}>
                <td>{r.name}</td>
                <td>{systemQty}</td>
                <td>
                  <input
                    className="btn"
                    type="number"
                    min="0"
                    value={r.physicalQty}
                    onChange={(e) => updatePhysical(r.itemId, e.target.value)}
                  />
                </td>
                <td className={delta === 0 ? '' : delta > 0 ? 'cell-warn' : 'cell-danger'}>
                  {delta > 0 ? `+${delta}` : delta}
                </td>
              </tr>
            )
          })}
          {!rows.length && (
            <tr><td colSpan="4">Sin items</td></tr>
          )}
        </tbody>
      </table>

      <div style={{ height: 12 }} />
      <button className="btn primary" type="submit">Guardar cierre</button>
      <div
        className="subtitle"
        style={{
          marginTop: 8,
          color: statusType === 'error' ? '#7a1f1f' : statusType === 'success' ? '#0f5f3e' : statusType === 'warn' ? '#7a4b1f' : undefined,
        }}
      >
        {status || ''}
      </div>
    </form>
  )
}
