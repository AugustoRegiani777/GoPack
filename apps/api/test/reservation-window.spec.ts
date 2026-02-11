import { validateReservationWindow } from '../src/utils/reservation-window'

describe('validateReservationWindow', () => {
  it('accepts 09:00 to 20:00 Europe/Madrid range', () => {
    expect(() =>
      validateReservationWindow('2026-02-10T09:00:00', '2026-02-10T20:00:00')
    ).not.toThrow()
  })

  it('rejects non 09:00 start', () => {
    expect(() =>
      validateReservationWindow('2026-02-10T10:00:00', '2026-02-10T20:00:00')
    ).toThrow('startDate must be 09:00 Europe/Madrid')
  })

  it('rejects non 20:00 end', () => {
    expect(() =>
      validateReservationWindow('2026-02-10T09:00:00', '2026-02-10T19:00:00')
    ).toThrow('endDate must be 20:00 Europe/Madrid')
  })

  it('rejects end before start', () => {
    expect(() =>
      validateReservationWindow('2026-02-10T09:00:00', '2026-02-09T20:00:00')
    ).toThrow('endDate must be after startDate')
  })
})
