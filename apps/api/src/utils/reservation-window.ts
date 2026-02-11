import { DateTime } from 'luxon'

// Enforce reservation window in Europe/Madrid: 09:00 to 20:00
export function validateReservationWindow(startISO: string, endISO: string) {
  const tz = 'Europe/Madrid'
  const start = DateTime.fromISO(startISO, { zone: tz })
  const end = DateTime.fromISO(endISO, { zone: tz })

  if (!start.isValid || !end.isValid) {
    throw new Error('Invalid startDate or endDate')
  }

  const startHour = start.hour + start.minute / 60
  const endHour = end.hour + end.minute / 60

  if (startHour != 9) {
    throw new Error('startDate must be 09:00 Europe/Madrid')
  }
  if (endHour != 20) {
    throw new Error('endDate must be 20:00 Europe/Madrid')
  }
  if (end <= start) {
    throw new Error('endDate must be after startDate')
  }
}
