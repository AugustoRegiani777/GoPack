'use client'

import { useEffect, useState } from 'react'
import { get, post } from './lib/clientApi'

function timeISO(dateStr, timeStr) {
  return `${dateStr}T${timeStr}`
}

export default function SalesReservationForm({ selectedPack, isOpen, onClose, onSuccess }) {
  const [itemsList, setItemsList] = useState([])
  const [firstName, setFirstName] = useState('Lucia')
  const [lastName, setLastName] = useState('Martinez')
  const [phone, setPhone] = useState('+34 600 123 456')
  const [deliveryMode, setDeliveryMode] = useState('HOME')
  const [address, setAddress] = useState('Calle del Mar 12')
  const [note, setNote] = useState('Llamar 10 min antes')
  const [startDate, setStartDate] = useState('2026-02-12')
  const [endDate, setEndDate] = useState('2026-02-13')
  const [itemId, setItemId] = useState('')
  const [qty, setQty] = useState(1)
  const [packItems, setPackItems] = useState([])
  const [status, setStatus] = useState('')
  const [statusType, setStatusType] = useState('info')
  const isHomeDelivery = deliveryMode === 'HOME'
  const catalogReady = itemsList.length > 0
  const hasUnresolvedItems = packItems.some((p) => !p.itemId)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const data = await get('/items')
        if (active) setItemsList(Array.isArray(data) ? data : [])
      } catch (e) {
        // keep silent fallback
      }
    }
    load()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!itemsList.length) return
    if (!itemId || !itemsList.find((it) => it.id === itemId)) {
      setItemId(itemsList[0].id)
    }
  }, [itemsList, itemId])

  useEffect(() => {
    if (!selectedPack) return
    const nextItems = selectedPack.items.map((p) => {
      const match = itemsList.find((it) => it.name.toLowerCase() === p.name.toLowerCase())
      return {
        itemId: match?.id,
        name: p.name,
        qty: Number(p.qty),
      }
    })
    setPackItems(nextItems)
  }, [selectedPack, itemsList])

  useEffect(() => {
    if (isHomeDelivery) return
    setAddress('')
    setNote('')
  }, [isHomeDelivery])

  // no availability checks in sales

  const addItem = () => {
    if (!itemId || Number(qty) <= 0) return
    setStatus('')
    const selected = itemsList.find((i) => i.id === itemId)
    if (!selected) return
    const existing = packItems.find((p) => p.itemId === itemId)
    const currentQty = existing ? Number(existing.qty) : 0
    const nextQty = currentQty + Number(qty)
    if (existing) {
      existing.qty = nextQty
      setPackItems([...packItems])
    } else {
      setPackItems([...packItems, { itemId, name: selected.name, qty: Number(qty) }])
    }
    setQty(1)
  }

  const removeItem = (id) => {
    setPackItems(packItems.filter((p) => p.itemId !== id))
  }

  const submit = async (e) => {
    e.preventDefault()
    setStatus('')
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
    if (!packItems.length) {
      setStatus('Agrega al menos un item.')
      setStatusType('error')
      return
    }
    if (!catalogReady) {
      setStatus('Cargando catalogo de items, intenta nuevamente en unos segundos.')
      setStatusType('warn')
      return
    }
    if (hasUnresolvedItems) {
      setStatus('Hay items del pack que no existen en el catalogo. Contacta al equipo.')
      setStatusType('error')
      return
    }
    setStatus('Enviando...')
    setStatusType('info')

    try {
      const customerName = [firstName, lastName].filter(Boolean).join(' ').trim()
      const noteParts = []
      if (isHomeDelivery && address) noteParts.push(`Direccion: ${address}`)
      if (isHomeDelivery && note) noteParts.push(`Nota: ${note}`)
      if (phone) noteParts.push(`Movil: ${phone}`)
      const combinedNote = noteParts.length ? noteParts.join(' | ') : undefined

      const payload = {
        customerName: customerName || undefined,
        channel: 'GOPACK_WEB',
        deliveryMode,
        note: combinedNote,
        startDate: timeISO(startDate, '09:00:00'),
        endDate: timeISO(endDate, '20:00:00'),
        items: packItems.map((p) => ({ itemId: p.itemId, qty: Number(p.qty) })),
      }
      const res = await post('/reservations', payload)
      setStatus('Reserva recibida. Te confirmaremos en breve.')
      setStatusType('success')
      setFirstName('')
      setLastName('')
      setPhone('')
      setDeliveryMode('HOME')
      setAddress('')
      setNote('')
      setStartDate('')
      setEndDate('')
      setQty(1)
      setPackItems([])
      if (onSuccess) onSuccess(res)
    } catch (e) {
      setStatus(e.message || 'Error')
      setStatusType('error')
    }
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal-card">
        <button className="modal-close" type="button" aria-label="Cerrar" onClick={onClose}>x</button>
        <div className="modal-header">
          <div>
            <div className="kicker">Pack seleccionado</div>
            <div style={{ fontWeight: 700 }}>{selectedPack?.name || 'Pack'}</div>
          </div>
        </div>
        <form className="card soft modal-form" onSubmit={submit}>
          <div className="grid-2">
            <label>
              Nombre
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Nombre" />
            </label>
            <label>
              Apellido
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Apellido" />
            </label>
            <label>
              Mono
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Movil" />
            </label>
            <label>
              Entrega
              <select value={deliveryMode} onChange={(e) => setDeliveryMode(e.target.value)}>
                <option value="HOME">Domicilio</option>
                <option value="PICKUP">Pickup</option>
                <option value="LAST_STOP">Ultima parada</option>
                <option value="VAN">Van</option>
              </select>
            </label>
            <label>
              Inicio
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </label>
            <label>
              Fin
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </label>
            <label>
              Direccion
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Direccion" disabled={!isHomeDelivery} />
            </label>
            <label>
              Nota
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nota" disabled={!isHomeDelivery} />
            </label>
          </div>

          <div style={{ height: 12 }} />

          <div className="card pack-card">
            <strong>Pack actual {selectedPack?.name ? `- ${selectedPack.name}` : ''}</strong>
            {!packItems.length && <div className="muted" style={{ marginTop: 8 }}>Sin items agregados.</div>}
            {packItems.map((p) => (
              <div key={`${p.itemId}-${p.name}`} className="pack-row">
                <div>{p.name}</div>
                <div style={{ textAlign: 'center' }}>{p.qty}</div>
                <button type="button" className="btn" onClick={() => removeItem(p.itemId)}>Eliminar</button>
              </div>
            ))}
          </div>

          <div style={{ height: 14 }} />
          <div className="kicker">Agrega mas!</div>

          <div className="grid-3 add-items" style={{ alignItems: 'end', marginTop: 8 }}>
            <label>
              Item
              <select value={itemId} onChange={(e) => setItemId(e.target.value)}>
                {itemsList.length === 0 && <option value="">Sin items</option>}
                {itemsList.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cantidad
              <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} />
            </label>
            <button className="btn secondary" type="button" onClick={addItem}>Agregar items</button>
          </div>

          <div style={{ height: 12 }} />
          <button className="btn primary" type="submit">
            Enviar reserva
          </button>
          {!catalogReady && (
            <div className="muted" style={{ marginTop: 6 }}>
              Cargando catalogo de items...
            </div>
          )}
          {hasUnresolvedItems && (
            <div className="muted" style={{ marginTop: 6 }}>
              Estamos sincronizando items del pack con el catalogo.
            </div>
          )}
          <div className={`status ${statusType}`}>
            {status}
          </div>
        </form>
      </div>

    </div>
  )
}
