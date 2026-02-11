'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { API_BASE, patch } from '../../lib/clientApi'

const statusLabel = {
  CONFIRMED: 'Confirmado',
  PENDING: 'Pendiente',
  REJECTED: 'Revisar',
  CANCELLED: 'Cancelado',
}

const statusClass = {
  CONFIRMED: 'badge ok',
  PENDING: 'badge warn',
  REJECTED: 'badge warn',
  CANCELLED: 'badge danger',
}

const statusHint = {
  PENDING: 'Se confirma automaticamente al inicio si hay stock.',
}

export default function ReservationsTable({ initial }) {
  const router = useRouter()
  const [rows, setRows] = useState(initial || [])
  const [error, setError] = useState('')
  const [loadingId, setLoadingId] = useState('')
  const authToken = process.env.NEXT_PUBLIC_AUTH_TOKEN || ''

  const formatDate = (value) => {
    if (!value) return '-'
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return '-'
    return d.toLocaleDateString('es-ES')
  }

  const formatDateTime = (value) => {
    if (!value) return '-'
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return '-'
    return `${d.toLocaleDateString('es-ES')} ${d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`
  }

  const shortId = (id) => (id ? id.slice(-4).toUpperCase() : '----')

  const displayCode = (row) => {
    if (!row?.createdAt) return shortId(row?.id)
    const d = new Date(row.createdAt)
    if (Number.isNaN(d.getTime())) return shortId(row?.id)
    const y = d.getFullYear()
    const m = `${d.getMonth() + 1}`.padStart(2, '0')
    const day = `${d.getDate()}`.padStart(2, '0')
    const hh = `${d.getHours()}`.padStart(2, '0')
    const mm = `${d.getMinutes()}`.padStart(2, '0')
    return `RES-${y}${m}${day}-${hh}${mm}-${shortId(row.id)}`
  }

  const sortedRows = [...rows].sort((a, b) => {
    const ad = new Date(a.startDate).getTime()
    const bd = new Date(b.startDate).getTime()
    if (Number.isFinite(ad) && Number.isFinite(bd) && ad !== bd) return ad - bd
    const ac = new Date(a.createdAt).getTime()
    const bc = new Date(b.createdAt).getTime()
    if (Number.isFinite(ac) && Number.isFinite(bc) && ac !== bc) return ac - bc
    return (a.id || '').localeCompare(b.id || '')
  })

  useEffect(() => {
    const url = authToken
      ? `${API_BASE}/reservations/stream?token=${encodeURIComponent(authToken)}`
      : `${API_BASE}/reservations/stream`
    let es
    try {
      es = new EventSource(url)
    } catch (e) {
      return undefined
    }

    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data)
        const reservation = payload?.reservation
        if (!reservation || !reservation.id) return

        if (payload.type === 'created') {
          setRows((prev) => {
            if (prev.some((r) => r.id === reservation.id)) return prev
            return [reservation, ...prev]
          })
          return
        }

        if (payload.type === 'updated') {
          setRows((prev) => prev.map((r) => (r.id === reservation.id ? { ...r, ...reservation } : r)))
          return
        }

        router.refresh()
      } catch (e) {
        // ignore malformed events
      }
    }

    es.onerror = () => {
      es.close()
    }

    return () => {
      es.close()
    }
  }, [router])

  const decide = async (id, status) => {
    setError('')
    setLoadingId(id)
    try {
      const updated = await patch(`/reservations/${id}`, { status })
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: updated.status } : r)))
      router.refresh()
    } catch (e) {
      setError(e.message || 'Error al actualizar la reserva.')
    } finally {
      setLoadingId('')
    }
  }

  return (
    <div>
      {error && <div className="subtitle" style={{ color: '#7a1f1f', marginBottom: 8 }}>{error}</div>}
      <table className="table">
        <thead>
          <tr>
            <th>Reserva</th>
            <th>Cliente</th>
            <th>Canal</th>
            <th>Estado</th>
            <th>Nota</th>
            <th>Rango</th>
            <th>Ingreso</th>
            <th>Accion</th>
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((r) => (
            <tr key={r.id}>
              <td>{displayCode(r)}</td>
              <td>{r.customerName || r.customerId || '?'}</td>
              <td>{r.channel}</td>
              <td><span className={statusClass[r.status] || 'badge'}>{statusLabel[r.status] || r.status}</span></td>
              <td>{statusHint[r.status] || '-'}</td>
              <td>{formatDate(r.startDate)} - {formatDate(r.endDate)}</td>
              <td>{formatDateTime(r.createdAt)}</td>
              <td>
                {r.status === 'PENDING' ? (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      className="btn"
                      type="button"
                      onClick={() => decide(r.id, 'CONFIRMED')}
                      disabled={loadingId === r.id}
                    >
                      Confirmar
                    </button>
                    <button
                      className="btn"
                      type="button"
                      onClick={() => decide(r.id, 'CANCELLED')}
                      disabled={loadingId === r.id}
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <span className="subtitle">-</span>
                )}
              </td>
            </tr>
          ))}
          {!sortedRows.length && (
            <tr><td colSpan="8">Sin reservas</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
