'use client'

import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { post, patch } from '../../lib/clientApi'

const ENTITY_OPTIONS = [
  { value: 'RESERVA', label: 'Reserva' },
  { value: 'CLIENTE', label: 'Cliente' },
  { value: 'VAN', label: 'Furgoneta GoFurgo' },
  { value: 'BONDI', label: 'GoBondi' },
]

const MOVE_OPTIONS = [
  { value: 'OUT', label: 'Salida (entrega)' },
  { value: 'IN', label: 'Entrada (devolucion)' },
]

const STATUS_LABELS = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  REJECTED: 'Revisar',
  CANCELLED: 'Cancelado',
}

const DELIVERY_LABELS = {
  HOME: 'Domicilio',
  PICKUP: 'Pickup',
  LAST_STOP: 'Ultima parada',
  VAN: 'Van',
}

const formatDate = (value) => {
  if (!value) return ''
  return new Date(value).toLocaleDateString('es-ES')
}

const buildReservationLabel = (res) => {
  const name = res.customerName || res.customerId || res.id
  const date = formatDate(res.startDate)
  return date ? `${name} - inicia ${date}` : `${name}`
}

const buildPackFromReservation = (res) =>
  (res?.items || []).map((ri) => ({
    itemId: ri.itemId,
    name: ri.item?.name || ri.itemId,
    qty: ri.qty,
  }))

export default function TenureForm({
  items,
  availability = [],
  depotId,
  reservations,
  assignedReservationIds = [],
  clientTenures = [],
  vehicleTenures = {},
}) {
  const router = useRouter()

  const [entityType, setEntityType] = useState('RESERVA')
  const [moveType, setMoveType] = useState('OUT')

  const [reservationId, setReservationId] = useState('')
  const [clientName, setClientName] = useState('')
  const [van, setVan] = useState('GOFURGO_VAN01')
  const [bondi, setBondi] = useState('GOBONDI1')

  const [extendEndDate, setExtendEndDate] = useState('')

  const [itemId, setItemId] = useState('')
  const [qty, setQty] = useState(1)
  const [packItems, setPackItems] = useState([])
  const [originPack, setOriginPack] = useState([])

  const [status, setStatus] = useState('')
  const [statusType, setStatusType] = useState('info')

  const allReservations = useMemo(() => reservations || [], [reservations])
  const availMap = useMemo(() => {
    const map = {}
    for (const a of availability || []) {
      map[a.itemId] = a.availableQty ?? a.available ?? 0
    }
    return map
  }, [availability])

  const assignableReservations = useMemo(() => {
    const assigned = new Set(assignedReservationIds || [])
    return allReservations
      .filter((r) => r.status === 'CONFIRMED' && !assigned.has(r.id))
      .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))
  }, [allReservations, assignedReservationIds])

  const selectedReservation = useMemo(
    () => allReservations.find((r) => r.id === reservationId) || null,
    [allReservations, reservationId]
  )

  const reservationPack = useMemo(
    () => (selectedReservation ? buildPackFromReservation(selectedReservation) : []),
    [selectedReservation]
  )
  const showReservationInfo = Boolean(selectedReservation && (entityType === 'RESERVA' || entityType === 'CLIENTE'))

  const primaryTitle = moveType === 'IN'
    ? 'Referencia de devolucion'
    : 'Destino de la tenencia'

  const primaryHint = moveType === 'IN'
    ? 'Selecciona quien devuelve el material.'
    : 'Selecciona quien queda a cargo del material.'

  const isVehicle = entityType === 'VAN' || entityType === 'BONDI'
  const showMovementStep = entityType !== 'RESERVA'
  const showAddItem = moveType === 'OUT'
  const allowEmptyPack = moveType === 'IN' && originPack.length > 0
  const useDelta = (entityType === 'CLIENTE' || isVehicle) && originPack.length > 0

  const formatDateInput = (value) => {
    if (!value) return ''
    return new Date(value).toISOString().slice(0, 10)
  }

  const loadVehicleTenure = (key) => {
    if (!key) return
    const base = (vehicleTenures[key]?.items || []).map((p) => ({
      itemId: p.itemId,
      name: p.name,
      qty: p.qty,
    }))
    const origin = base.map((p) => ({ ...p }))
    const current = base.map((p) => ({ ...p }))
    setOriginPack(origin)
    setPackItems(current)
  }

  useEffect(() => {
    if (entityType === 'RESERVA') {
      setMoveType('OUT')
    }
  }, [entityType])

  useEffect(() => {
    if (entityType === 'RESERVA') {
      setClientName('')
      if (reservationId) {
        applyReservation(reservationId)
      } else {
        setPackItems([])
        setOriginPack([])
        setExtendEndDate('')
      }
      return
    }
    if (entityType === 'CLIENTE') {
      if (clientName) {
        applyClientTenure(clientName)
      } else {
        setPackItems([])
        setOriginPack([])
        setExtendEndDate('')
      }
      return
    }
    if (entityType === 'VAN' || entityType === 'BONDI') {
      setReservationId('')
      setClientName('')
      setExtendEndDate('')
    }
  }, [entityType])

  useEffect(() => {
    if (entityType === 'VAN') {
      loadVehicleTenure(van)
    }
    if (entityType === 'BONDI') {
      loadVehicleTenure(bondi)
    }
  }, [entityType, van, bondi, vehicleTenures])

  useEffect(() => {
    if (items.length && !itemId) {
      setItemId('')
    }
  }, [items])

  const applyReservation = (id, { asClient } = {}) => {
    setReservationId(id)
    const res = allReservations.find((r) => r.id === id)
    if (!res) return

    if (asClient) {
      setClientName(res.customerName || res.customerId || res.id)
    }

    const pack = buildPackFromReservation(res)
    setPackItems(pack)
    setOriginPack(pack.map((p) => ({ ...p })))

    setMoveType('OUT')
    setExtendEndDate(formatDateInput(res.endDate))
  }

  const applyClientTenure = (ref) => {
    setClientName(ref)
    const tenure = clientTenures.find((t) => t.ref === ref)
    if (!tenure) return
    if (tenure.resId) setReservationId(tenure.resId)
    else setReservationId('')
    if (tenure.dueDate) setExtendEndDate(formatDateInput(tenure.dueDate))
    else setExtendEndDate('')
    setPackItems(tenure.items || [])
    setOriginPack((tenure.items || []).map((p) => ({ ...p })))
    setMoveType('IN')
  }

  const addItem = () => {
    const nextQty = Number(qty)
    if (!itemId || Number.isNaN(nextQty) || nextQty <= 0) return

    const selected = items.find((i) => i.id === itemId)
    if (!selected) return
    if (moveType === 'OUT') {
      const available = availMap[itemId] ?? null
      if (available !== null) {
        const existing = packItems.find((p) => p.itemId === itemId)
        const currentQty = existing ? Number(existing.qty) : 0
        const originQty = originPack.find((p) => p.itemId === itemId)?.qty || 0
        const nextTotal = currentQty + nextQty
        const delta = nextTotal - Number(originQty)
        if (delta > available) {
          setStatus(`Stock insuficiente: ${selected.name}. Disponible ${available}, solicitado ${delta}.`)
          setStatusType('error')
          return
        }
      }
    }

    setPackItems((prev) => {
      const existing = prev.find((p) => p.itemId === itemId)
      if (existing) {
        return prev.map((p) => (p.itemId === itemId ? { ...p, qty: p.qty + nextQty } : p))
      }
      return [...prev, { itemId, name: selected.name, qty: nextQty }]
    })

    setItemId('')
    setQty(1)
  }

  const removeItem = (id) => {
    setPackItems((prev) => prev.filter((p) => p.itemId !== id))
  }

  const updatePackQty = (id, nextQty) => {
    if (nextQty === '') {
      setPackItems((prev) => prev.map((p) => (p.itemId === id ? { ...p, qty: '' } : p)))
      return
    }
    const value = Number(nextQty)
    if (!Number.isFinite(value) || value < 0) return
    if (value === 0) {
      removeItem(id)
      return
    }
    setPackItems((prev) => prev.map((p) => (p.itemId === id ? { ...p, qty: value } : p)))
  }

  const resolveEntity = (type, opts) => {
    if (type === 'RESERVA') {
      return { tenureType: 'CLIENTE', tenureRef: opts.reservationId || '' }
    }
    if (type === 'CLIENTE') {
      let ref = opts.clientName || ''
      if (!ref && opts.reservationId) {
        const res = allReservations.find((r) => r.id === opts.reservationId)
        ref = res?.customerName || res?.customerId || res?.id || ''
      }
      return { tenureType: 'CLIENTE', tenureRef: ref }
    }
    if (type === 'VAN') {
      return { tenureType: opts.van, tenureRef: opts.van }
    }
    if (type === 'BONDI') {
      return { tenureType: opts.bondi, tenureRef: opts.bondi }
    }
    return { tenureType: 'CLIENTE', tenureRef: '' }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!depotId) {
      setStatus('No se encontro el Deposito.')
      setStatusType('error')
      return
    }
    if (packItems.length && packItems.some((p) => p.qty === '' || Number(p.qty) <= 0 || Number.isNaN(Number(p.qty)))) {
      setStatus('Completa las cantidades del pack.')
      setStatusType('error')
      return
    }
    if (packItems.length === 0 && !allowEmptyPack) {
      setStatus('Agrega items antes de confirmar.')
      setStatusType('error')
      return
    }
    if (moveType === 'OUT') {
      const errors = []
      if (useDelta) {
        const original = new Map(originPack.map((p) => [p.itemId, Number(p.qty) || 0]))
        for (const p of packItems) {
          const base = original.get(p.itemId) || 0
          const delta = Number(p.qty) - base
          if (delta <= 0) continue
          const available = availMap[p.itemId]
          if (available !== undefined && delta > available) {
            errors.push(`Stock insuficiente: ${p.name}. Disponible ${available}, solicitado ${delta}.`)
          }
        }
      } else {
        for (const p of packItems) {
          const available = availMap[p.itemId]
          if (available !== undefined && Number(p.qty) > available) {
            errors.push(`Stock insuficiente: ${p.name}. Disponible ${available}, solicitado ${p.qty}.`)
          }
        }
      }
      if (errors.length) {
        setStatus(errors.join(' '))
        setStatusType('error')
        return
      }
    }

    setStatus('Enviando...')
    setStatusType('info')

    try {
      if (reservationId && (entityType === 'RESERVA' || entityType === 'CLIENTE')) {
        await patch(`/reservations/${reservationId}`, {
          items: packItems.map((p) => ({ itemId: p.itemId, qty: Number(p.qty) })),
        })
      }

      const primary = resolveEntity(entityType, {
        reservationId,
        clientName,
        van,
        bondi,
      })

      if (moveType === 'OUT') {
        if (!primary.tenureRef) {
          setStatus('Completa el destino de la tenencia.')
          setStatusType('error')
          return
        }

        if (useDelta) {
          const original = new Map(originPack.map((p) => [p.itemId, Number(p.qty) || 0]))
          const updated = new Map(packItems.map((p) => [p.itemId, Number(p.qty) || 0]))
          const deltas = []
          for (const [itemIdKey, qtyValue] of updated.entries()) {
            const baseQty = original.get(itemIdKey) || 0
            const delta = qtyValue - baseQty
            if (delta > 0) {
              deltas.push({ itemId: itemIdKey, qty: delta })
            }
          }
          if (deltas.length === 0) {
            setStatus('Agrega items para enviar.')
            setStatusType('error')
            return
          }
          for (const delta of deltas) {
            await post('/movements', {
              itemId: delta.itemId,
              qty: Number(delta.qty),
              reason: 'RESERVATION_OUT',
              fromLocationId: depotId,
              tenureType: primary.tenureType,
              tenureRef: primary.tenureRef,
              note: 'Salida',
            })
          }
        } else {
          for (const p of packItems) {
            await post('/movements', {
              itemId: p.itemId,
              qty: Number(p.qty),
              reason: 'RESERVATION_OUT',
              fromLocationId: depotId,
              tenureType: primary.tenureType,
              tenureRef: primary.tenureRef,
              note: 'Salida',
            })
          }
        }
      } else {
        if (!primary.tenureRef) {
          setStatus('Completa la referencia de quien devuelve.')
          setStatusType('error')
          return
        }

        if (useDelta) {
          const original = new Map(originPack.map((p) => [p.itemId, Number(p.qty) || 0]))
          const updated = new Map(packItems.map((p) => [p.itemId, Number(p.qty) || 0]))
          const deltas = []
          for (const [itemIdKey, baseQty] of original.entries()) {
            const nextQty = updated.get(itemIdKey) || 0
            const delta = baseQty - nextQty
            if (delta > 0) {
              deltas.push({ itemId: itemIdKey, qty: delta })
            }
          }
          if (deltas.length === 0) {
            setStatus('Reduce items para devolver.')
            setStatusType('error')
            return
          }
          for (const delta of deltas) {
            await post('/movements', {
              itemId: delta.itemId,
              qty: Number(delta.qty),
              reason: 'RESERVATION_RETURN',
              toLocationId: depotId,
              tenureType: primary.tenureType,
              tenureRef: primary.tenureRef,
              note: 'Devolucion',
            })
          }
        } else {
          for (const p of packItems) {
            await post('/movements', {
              itemId: p.itemId,
              qty: Number(p.qty),
              reason: 'RESERVATION_RETURN',
              toLocationId: depotId,
              tenureType: primary.tenureType,
              tenureRef: primary.tenureRef,
              note: 'Devolucion',
            })
          }
        }
      }

      setStatus('OK')
      setStatusType('success')
      setEntityType('RESERVA')
      setMoveType('OUT')
      setReservationId('')
      setClientName('')
      setExtendEndDate('')
      setPackItems([])
      setOriginPack([])
      setItemId('')
      setQty(1)
      router.refresh()
    } catch (e) {
      setStatus(e.message || 'Error')
      setStatusType('error')
    }
  }

  const applyExtension = async () => {
    if (!extendEndDate || !reservationId) {
      setStatus('Selecciona una fecha y una reserva.')
      setStatusType('error')
      return
    }
    try {
      const res = await patch(`/reservations/${reservationId}`, {
        endDate: `${extendEndDate}T20:00:00`,
        force: true,
      })
      if (res?.warnings?.length) {
        setStatus(`Fecha actualizada. ${res.warnings.join(' ')}`)
        setStatusType('warn')
      } else {
        setStatus('Fecha actualizada.')
        setStatusType('success')
      }
      router.refresh()
    } catch (e) {
      setStatus(e.message || 'Error')
      setStatusType('error')
    }
  }

  const deliveryText = selectedReservation?.note || DELIVERY_LABELS[selectedReservation?.deliveryMode] || 'Sin direccion'

  return (
    <form className="card" onSubmit={submit}>
      <div className="section-title">Registrar tenencia</div>
      <div className="subtitle">Salida o devolucion con referencia clara.</div>

      <div className="form-step">
        <div className="step-header">
          <span className="step-pill">1</span>
          <div>
            <div className="step-title">{primaryTitle}</div>
            <div className="step-hint">{primaryHint}</div>
          </div>
        </div>

        <div className="option-grid">
          {ENTITY_OPTIONS.map((opt) => (
            <button
              type="button"
              key={opt.value}
              className={`option-card ${entityType === opt.value ? 'active' : ''}`}
              onClick={() => setEntityType(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {entityType === 'RESERVA' && (
          <div className="grid-2">
            <label>
              Reserva
              <select className="btn" value={reservationId} onChange={(e) => applyReservation(e.target.value)}>
                <option value="">Selecciona una reserva</option>
                {assignableReservations.map((r) => (
                  <option key={r.id} value={r.id}>
                    {buildReservationLabel(r)}
                  </option>
                ))}
                {!assignableReservations.length && (
                  <option value="" disabled>Sin reservas confirmadas</option>
                )}
              </select>
            </label>
          </div>
        )}

        {entityType === 'CLIENTE' && (
          <div className="grid-2">
            <label>
              Cliente con tenencia activa
              <select className="btn" value={clientName} onChange={(e) => applyClientTenure(e.target.value)}>
                <option value="">Selecciona un cliente</option>
                {clientTenures.map((t) => (
                  <option key={t.ref} value={t.ref}>
                    {t.ref}{t.dueDate ? ` - vence ${formatDate(t.dueDate)}` : ''}
                  </option>
                ))}
                {!clientTenures.length && (
                  <option value="" disabled>Sin tenencias activas</option>
                )}
              </select>
            </label>
          </div>
        )}

        {entityType === 'VAN' && (
          <div className="grid-2">
            <label>
              Furgoneta
              <select className="btn" value={van} onChange={(e) => setVan(e.target.value)}>
                <option value="GOFURGO_VAN01">GOFURGO_VAN01</option>
                <option value="GOFURGO_VAN02">GOFURGO_VAN02</option>
                <option value="GOFURGO_VAN03">GOFURGO_VAN03</option>
                <option value="GOFURGO_VAN04">GOFURGO_VAN04</option>
                <option value="GOFURGO_VAN05">GOFURGO_VAN05</option>
              </select>
            </label>
          </div>
        )}

        {entityType === 'BONDI' && (
          <div className="grid-2">
            <label>
              GoBondi
              <select className="btn" value={bondi} onChange={(e) => setBondi(e.target.value)}>
                <option value="GOBONDI1">GOBONDI1</option>
                <option value="GOBONDI2">GOBONDI2</option>
              </select>
            </label>
          </div>
        )}

        {showReservationInfo && (
          <div className="info-card">
            <div className="info-row">
              <span>Cliente</span>
              <strong>{selectedReservation.customerName || selectedReservation.customerId || selectedReservation.id}</strong>
            </div>
            <div className="info-row">
              <span>Entrega</span>
              <strong>{deliveryText}</strong>
            </div>
            <div className="info-row">
              <span>Devolucion</span>
              <strong>{formatDate(selectedReservation.endDate)}</strong>
            </div>
            <div className="info-row">
              <span>Rango</span>
              <strong>{formatDate(selectedReservation.startDate)} - {formatDate(selectedReservation.endDate)}</strong>
            </div>
            <div className="info-row">
              <span>Estado</span>
              <span className="badge">{STATUS_LABELS[selectedReservation.status] || selectedReservation.status}</span>
            </div>
            <div className="tenure-chips">
              {reservationPack.map((item) => (
                <span className="chip" key={item.itemId}>{item.name}: {item.qty}</span>
              ))}
              {!reservationPack.length && <span className="chip">Sin items</span>}
            </div>
          </div>
        )}
      </div>

      {showMovementStep && (
        <div className="form-step">
          <div className="step-header">
            <span className="step-pill">2</span>
            <div>
              <div className="step-title">Movimiento</div>
              <div className="step-hint">Entrega o devolucion.</div>
            </div>
          </div>

          <div className="option-grid">
            {MOVE_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.value}
                className={`option-card ${moveType === opt.value ? 'active' : ''}`}
                onClick={() => setMoveType(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="form-step">
        <div className="step-header">
          <span className="step-pill">3</span>
          <div>
            <div className="step-title">Pack de items</div>
            <div className="step-hint">Edita el pack segun el movimiento.</div>
          </div>
        </div>

        {isVehicle && (
          <div className="subtitle">
            Este pack refleja la tenencia actual. Ajusta cantidades para sumar (salida) o restar (devolucion).
          </div>
        )}

        {showAddItem ? (
          <div className="pack-grid">
            <label>
              Item
              <select className="btn" value={itemId} onChange={(e) => setItemId(e.target.value)}>
                <option value="">Seleccionar item</option>
                {items.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.name} (disp: {availMap[it.id] ?? 0})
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
        ) : (
          <div className="subtitle">
            Para devolucion, ajusta las cantidades en el pack actual.
          </div>
        )}

        <div className="info-card">
          <div className="section-title">Pack actual</div>
          {packItems.length === 0 && (
            <div className="subtitle">
              {allowEmptyPack ? 'Se devolvera todo el pack actual.' : 'Sin items agregados.'}
            </div>
          )}
          {packItems.length > 0 && (
            <div className="subtitle">
              Total items: {packItems.reduce((sum, p) => sum + Number(p.qty || 0), 0)}
            </div>
          )}
          {packItems.map((p) => (
            <div key={p.itemId} className="pack-row">
              <div>{p.name}</div>
              <div style={{ textAlign: 'center' }}>
                <input
                  className="btn"
                  type="number"
                  min="0"
                  value={p.qty}
                  onChange={(e) => updatePackQty(p.itemId, e.target.value)}
                />
              </div>
              <button type="button" className="btn" onClick={() => removeItem(p.itemId)}>Eliminar</button>
            </div>
          ))}
        </div>
      </div>

      {(entityType === 'RESERVA' || entityType === 'CLIENTE') && (
        <div className="info-card" style={{ marginBottom: 12 }}>
          <div className="section-title">{entityType === 'RESERVA' ? 'Extender devolucion (opcional)' : 'Modificar reserva'}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 8 }}>
            <input className="btn" type="date" value={extendEndDate} onChange={(e) => setExtendEndDate(e.target.value)} />
            <button className="btn" type="button" onClick={applyExtension}>Aplicar</button>
          </div>
          {entityType === 'CLIENTE' && (
            <div className="subtitle">Se extiende aunque no haya stock. El faltante se suma al plan de compras.</div>
          )}
        </div>
      )}

      <button className="btn primary" type="submit">Confirmar movimiento</button>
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
