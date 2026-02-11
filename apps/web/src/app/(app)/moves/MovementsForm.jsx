'use client'

import { useMemo, useState } from 'react'
import { post } from '../../lib/clientApi'

export default function MovementsForm({ items, availability = [], depotId }) {
  const [itemId, setItemId] = useState(items[0]?.id || '')
  const [qty, setQty] = useState(1)
  const [direction, setDirection] = useState('OUT')
  const [reason, setReason] = useState('TRANSFER')
  const [status, setStatus] = useState(null)
  const [confirmStep, setConfirmStep] = useState(false)
  const availMap = useMemo(() => {
    const map = {}
    for (const a of availability || []) {
      map[a.itemId] = a.availableQty ?? a.available ?? 0
    }
    return map
  }, [availability])

  const submit = async (e) => {
    e.preventDefault()
    if (!confirmStep) {
      setConfirmStep(true)
      setStatus('Revisa el movimiento y confirma para guardar.')
      return
    }
    const available = availMap[itemId]
    if (direction === 'OUT' && available !== undefined && Number(qty) > available) {
      setStatus(`Stock insuficiente. Disponible ${available}, solicitado ${qty}.`)
      return
    }
    setStatus('Enviando...')

    const body = {
      itemId,
      qty: Number(qty),
      reason,
      fromLocationId: direction === 'OUT' ? depotId : undefined,
      toLocationId: direction === 'IN' ? depotId : undefined,
      note: 'Movimiento manual',
    }

    try {
      await post('/movements', body)
      setStatus('OK')
      setQty(1)
      setConfirmStep(false)
    } catch (e) {
      setStatus(e.message || 'Error')
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <div className="section-title">Registrar movimiento</div>
      <div className="grid-2">
        <label>
          ?tem
          <select
            className="btn"
            value={itemId}
            onChange={(e) => {
              setItemId(e.target.value)
              setConfirmStep(false)
            }}
          >
            {items.map((it) => (
              <option key={it.id} value={it.id}>
                {it.name} (disp: {availMap[it.id] ?? 0})
              </option>
            ))}
          </select>
        </label>
        <label>
          Cantidad
          <input
            className="btn"
            type="number"
            min="1"
            value={qty}
            onChange={(e) => {
              setQty(e.target.value)
              setConfirmStep(false)
            }}
          />
        </label>
        <label>
          Direcci?n
          <select
            className="btn"
            value={direction}
            onChange={(e) => {
              setDirection(e.target.value)
              setConfirmStep(false)
            }}
          >
            <option value="OUT">Salida del dep?sito</option>
            <option value="IN">Entrada al dep?sito</option>
          </select>
        </label>
        <label>
          Motivo
          <select
            className="btn"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              setConfirmStep(false)
            }}
          >
            <option value="TRANSFER">Transferencia</option>
            <option value="PURCHASE">Compra</option>
            <option value="ADJUSTMENT">Ajuste</option>
            <option value="DAMAGE">Da?o</option>
            <option value="LOSS">P?rdida</option>
          </select>
        </label>
      </div>

      <div style={{ height: 12 }} />
      <button className="btn primary" type="submit">
        {confirmStep ? 'Confirmar movimiento' : 'Guardar movimiento'}
      </button>
      <div className="subtitle" style={{ marginTop: 8 }}>{status || ''}</div>
    </form>
  )
}
