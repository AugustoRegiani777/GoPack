import { Body, Controller, Get, Post } from '@nestjs/common'
import { ReconciliationService } from './reconciliation.service'
import { CreateReconciliationDto } from './reconciliation.dto'

@Controller('reconciliation')
export class ReconciliationController {
  constructor(private readonly service: ReconciliationService) {}

  @Get()
  list() {
    return this.service.list()
  }

  @Post()
  create(@Body() dto: CreateReconciliationDto) {
    return this.service.create(dto)
  }
}
