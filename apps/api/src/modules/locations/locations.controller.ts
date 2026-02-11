import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common'
import { LocationsService } from './locations.service'
import { CreateLocationDto, UpdateLocationDto } from './locations.dto'

@Controller('locations')
export class LocationsController {
  constructor(private readonly service: LocationsService) {}

  @Get()
  list() {
    return this.service.list()
  }

  @Post()
  create(@Body() dto: CreateLocationDto) {
    return this.service.create(dto)
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateLocationDto) {
    return this.service.update(id, dto)
  }
}
