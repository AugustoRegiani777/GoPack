import { Injectable, MessageEvent } from '@nestjs/common'
import { Observable, Subject } from 'rxjs'
import { map } from 'rxjs/operators'

export type ReservationEventType = 'created' | 'updated'

export type ReservationEventPayload = {
  type: ReservationEventType
  reservation: unknown
  at: string
}

@Injectable()
export class ReservationsEventsService {
  private readonly subject = new Subject<ReservationEventPayload>()

  stream(): Observable<MessageEvent> {
    return this.subject.asObservable().pipe(map((data) => ({ data })))
  }

  emit(type: ReservationEventType, reservation: unknown) {
    this.subject.next({ type, reservation, at: new Date().toISOString() })
  }
}
