import { Body, Controller, Get, Post } from '@nestjs/common'
import { MovementsService } from './movements.service'
import { CreateMovementDto } from './movements.dto'

@Controller('movements')
export class MovementsController {
  constructor(private readonly service: MovementsService) {}

  @Get()
  list() {
    return this.service.list()
  }

  @Post()
  create(@Body() dto: CreateMovementDto) {
    return this.service.create(dto)
  }
}
