import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common'
import { ItemsService } from './items.service'
import { CreateItemDto, UpdateItemDto } from './items.dto'

@Controller('items')
export class ItemsController {
  constructor(private readonly service: ItemsService) {}

  @Get()
  list() {
    return this.service.list()
  }

  @Post()
  create(@Body() dto: CreateItemDto) {
    return this.service.create(dto)
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateItemDto) {
    return this.service.update(id, dto)
  }
}
