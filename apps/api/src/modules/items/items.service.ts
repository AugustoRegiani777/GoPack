import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { CreateItemDto, UpdateItemDto } from './items.dto'

@Injectable()
export class ItemsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.item.findMany({ orderBy: { name: 'asc' } })
  }

  create(dto: CreateItemDto) {
    return this.prisma.item.create({ data: { name: dto.name, unit: dto.unit ?? 'unidad', active: dto.active ?? true } })
  }

  update(id: string, dto: UpdateItemDto) {
    return this.prisma.item.update({ where: { id }, data: dto })
  }
}
