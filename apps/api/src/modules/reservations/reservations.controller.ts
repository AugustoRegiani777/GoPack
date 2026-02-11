import { Body, Controller, Get, Patch, Param, Post, Sse } from '@nestjs/common'
import { ReservationsService } from './reservations.service'
import { CreateReservationDto, UpdateReservationDto } from './reservations.dto'
import { ReservationsEventsService } from './reservations.events'

@Controller('reservations')
export class ReservationsController {
  constructor(
    private readonly service: ReservationsService,
    private readonly events: ReservationsEventsService,
  ) {}

  @Get()
  list() {
    return this.service.list()
  }

  @Sse('stream')
  stream() {
    return this.events.stream()
  }

  @Post()
  create(@Body() dto: CreateReservationDto) {
    return this.service.create(dto)
  }

  @Post('confirm-due')
  confirmDue() {
    return this.service.confirmDueReservations()
  }


  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateReservationDto) {
    return this.service.update(id, dto)
  }
}

