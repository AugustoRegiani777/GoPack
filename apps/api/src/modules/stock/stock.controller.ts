import { Body, Controller, Get, Post, Query } from '@nestjs/common'
import { StockService } from './stock.service'
import { UpsertStockDto } from './stock.dto'

@Controller('stock')
export class StockController {
  constructor(private readonly service: StockService) {}

  @Get()
  list() {
    return this.service.list()
  }

  @Get('availability')
  availability(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('excludeReservationId') excludeReservationId?: string,
    @Query('includePending') includePending?: string
  ) {
    return this.service.availability({
      startDate,
      endDate,
      excludeReservationId,
      includePending: includePending === 'true',
    })
  }

  @Get('forecast')
  forecast(
    @Query('days') days?: string,
    @Query('includePending') includePending?: string,
    @Query('useStock') useStock?: string
  ) {
    return this.service.forecast({
      days: days ? Number(days) : 14,
      includePending: includePending !== 'false',
      useStock: useStock === 'true',
    })
  }

  @Post()
  upsert(@Body() dto: UpsertStockDto) {
    return this.service.upsert(dto)
  }
}
