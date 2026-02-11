import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { CreateLocationDto, UpdateLocationDto } from './locations.dto'

@Injectable()
export class LocationsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.location.findMany({ orderBy: { name: 'asc' } })
  }

  create(dto: CreateLocationDto) {
    return this.prisma.location.create({ data: dto })
  }

  update(id: string, dto: UpdateLocationDto) {
    return this.prisma.location.update({ where: { id }, data: dto })
  }
}
