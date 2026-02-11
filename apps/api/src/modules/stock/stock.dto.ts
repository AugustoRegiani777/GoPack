import { IsInt, IsString, Min } from 'class-validator'
import { Type } from 'class-transformer'

export class UpsertStockDto {
  @IsString()
  itemId: string

  @IsString()
  locationId: string

  @Type(() => Number)
  @IsInt()
  @Min(0)
  quantity: number

  @Type(() => Number)
  @IsInt()
  @Min(0)
  reservedQty: number
}
