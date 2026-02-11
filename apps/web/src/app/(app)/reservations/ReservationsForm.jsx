'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { get, post } from '../../lib/clientApi'

function timeISO(dateStr, timeStr) {
  return `${dateStr}T${timeStr}`
}

export default function ReservationsForm({ items, availability }) {
  const [itemsList, setItemsList] = useState(items || [])
  const [availabilityList, setAvailabilityList] = useState(availability || [])
  const [customerName, setCustomerName] = useState('')
  const [channel, setChannel] = useState('GOPACK_WEB')
  const [deliveryMode, setDeliveryMode] = useState('HOME')
  const [note, setNote] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const [itemId, setItemId] = useState(items[0]?.id || '')
  const [qty, setQty] = useState(1)
  const [packItems, setPackItems] = useState([])

  const [status, setStatus] = useState(null)
  const [statusType, setStatusType] = useState('info')
  const router = useRouter()
  const availMap = {}
  for (const a of availabilityList) {
    availMap[a.itemId] = a
  }

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        if (itemsList.length === 0) {
          const data = await get('/items')
          if (active) setItemsList(Array.isArray(data) ? data : [])
        }
        if (availabilityList.length === 0) {
          const data = await get('/stock/availability')
          if (active) setAvailabilityList(Array.isArray(data) ? data : [])
        }
      } catch (e) {
        // keep silent fallback
      }
    }
    load()
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    const loadAvailability = async () => {
      try {
        const params = new URLSearchParams()
        if (startDate && endDate) {
          params.set('startDate', startDate)
          params.set('endDate', endDate)
        }
        const url = params.toString()
          ? `/stock/availability?${params.toString()}`
          : '/stock/availability'
        const data = await get(url)
        if (active) setAvailabilityList(Array.isArray(data) ? data : [])
      } catch (e) {
        // keep silent fallback
      }
    }
    loadAvailability()
    return () => { active = false }
  }, [startDate, endDate])

  useEffect(() => {
    if (!itemsList.length) return
    if (!itemId || !itemsList.find((it) => it.id === itemId)) {
      setItemId(itemsList[0].id)
    }
  }, [itemsList])

  const addItem = () => {
    if (!itemId || Number(qty) <= 0) return
    setStatus(null)
    const selected = itemsList.find((i) => i.id === itemId)
    if (!selected) return
    const existing = packItems.find((p) => p.itemId === itemId)
    const currentQty = existing ? Number(existing.qty) : 0
    const nextQty = currentQty + Number(qty)

    if (existing) {
      existing.qty += Number(qty)
      setPackItems([...packItems])
    } else {
      setPackItems([...packItems, { itemId, name: selected.name, qty: Number(qty) }])
    }

    setItemId(itemsList[0]?.id || '')
    setQty(1)
  }

  const removeItem = (id) => {
    setPackItems(packItems.filter((p) => p.itemId !== id))
  }

  const submit = async (e) => {
    e.preventDefault()

    if (!startDate || !endDate) {
      setStatus('Selecciona fechas de inicio y fin.')
      setStatusType('error')
      return
    }
    if (endDate < startDate) {
      setStatus('La fecha de fin debe ser igual o mayor que la de inicio.')
      setStatusType('error')
      return
    }
    if (packItems.length === 0) {
      setStatus('Agrega al menos un item al pack.')
      setStatusType('error')
      return
    }
    const errors = []
    for (const p of packItems) {
      if (Number(p.qty) <= 0 || Number.isNaN(Number(p.qty))) {
        errors.push(`Cantidad invalida para ${p.name}.`)
      }
    }
    if (errors.length) {
      setStatus(errors.join(' '))
      setStatusType('error')
      return
    }

    setStatus('Enviando...')
    setStatusType('info')

    try {
      const payload = {
        customerName: customerName || undefined,
        channel,
        deliveryMode,
        note: note || undefined,
        startDate: timeISO(startDate, '09:00:00'),
        endDate: timeISO(endDate, '20:00:00'),
        items: packItems.map((p) => ({ itemId: p.itemId, qty: Number(p.qty) })),
      }

      const res = await post('/reservations', payload)
      if (res?.warnings?.length) {
        setStatus(`Reserva pendiente. Se confirmara al inicio si hay stock. ${res.warnings.join(' ')}`)
        setStatusType('warn')
      } else {
        setStatus(`Reserva creada (${res.status}).`)
        setStatusType('success')
      }
      setCustomerName('')
      setChannel('GOPACK_WEB')
      setDeliveryMode('HOME')
      setNote('')
      setStartDate('')
      setEndDate('')
      setItemId(itemsList[0]?.id || '')
      setQty(1)
      setPackItems([])
      router.refresh()
    } catch (e) {
      setStatus(e.message || 'Error')
      setStatusType('error')
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <div className="section-title">Nueva reserva</div>
      <div className="grid-2">
        <label>
          Cliente
          <input className="btn" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Nombre" />
        </label>
        <label>
          Canal
          <select className="btn" value={channel} onChange={(e) => setChannel(e.target.value)}>
            <option value="GOPACK_WEB">GoPack Web</option>
            <option value="GOBONDI">GoBondi</option>
            <option value="GOPREMIUM">GoPremium</option>
            <option value="GOFURGO">GoFurgo</option>
          </select>
        </label>
        <label>
          Entrega
          <select className="btn" value={deliveryMode} onChange={(e) => setDeliveryMode(e.target.value)}>
            <option value="HOME">Domicilio</option>
            <option value="PICKUP">Pickup</option>
            <option value="LAST_STOP">Ultima parada</option>
            <option value="VAN">Van</option>
          </select>
        </label>
        <label>
          Direccion (opcional)
          <input className="btn" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Direccion de entrega" />
        </label>
        <label>
          Inicio (09:00)
          <input className="btn" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </label>
        <label>
          Fin (20:00)
          <input className="btn" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </label>
      </div>

      <div style={{ height: 12 }} />

      <div className="grid-2" style={{ alignItems: 'end' }}>
        <label>
          Item
          <select className="btn" value={itemId} onChange={(e) => setItemId(e.target.value)}>
            {itemsList.length === 0 && <option value="">Sin items</option>}
            {itemsList.map((it) => (
              <option key={it.id} value={it.id}>
                {it.name} (disp: {availMap[it.id]?.availableQty ?? 0})
              </option>
            ))}
          </select>
        </label>
        <label>
          Cantidad
          <input className="btn" type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} />
        </label>
        <button className="btn" type="button" onClick={addItem}>Agregar item</button>
      </div>

      <div style={{ height: 12 }} />
      <div className="subtitle">
        Disponibilidad calculada para el rango seleccionado (09:00-20:00).
      </div>

      <div className="card" style={{ background: '#fffdf8' }}>
        <div className="section-title">Pack actual</div>
        {packItems.length === 0 && <div className="subtitle">Sin items agregados.</div>}
        {packItems.length > 0 && (
          <div className="subtitle">
            Total items: {packItems.reduce((sum, p) => sum + Number(p.qty || 0), 0)}
          </div>
        )}
        {packItems.map((p) => (
          <div key={p.itemId} style={{ display: 'grid', gridTemplateColumns: '1fr 80px 120px', gap: 8, alignItems: 'center', padding: '6px 0', borderBottom: '1px dashed var(--line)' }}>
            <div>{p.name}</div>
            <div style={{ textAlign: 'center' }}>{p.qty}</div>
            <button type="button" className="btn" onClick={() => removeItem(p.itemId)}>Eliminar</button>
          </div>
        ))}
      </div>

      <div style={{ height: 12 }} />
      <button className="btn primary" type="submit">Confirmar pack</button>
      <div
        className="subtitle"
        style={{
          marginTop: 8,
          color: statusType === 'error' ? '#7a1f1f' : statusType === 'warn' ? '#7a4b1f' : statusType === 'success' ? '#0f5f3e' : undefined,
        }}
      >
        {status || ''}
      </div>
    </form>
  )
}
