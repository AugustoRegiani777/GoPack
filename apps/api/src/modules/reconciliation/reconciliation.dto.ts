import { ArrayMinSize, IsArray, IsBoolean, IsDateString, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator'
import { Type } from 'class-transformer'

export class ReconciliationItemDto {
  @IsString()
  itemId: string

  @IsString()
  locationId: string

  @Type(() => Number)
  @IsInt()
  @Min(0)
  systemQty: number

  @Type(() => Number)
  @IsInt()
  @Min(0)
  physicalQty: number
}

export class CreateReconciliationDto {
  @IsDateString()
  date: string

  @IsOptional()
  @IsString()
  note?: string

  @IsOptional()
  @IsBoolean()
  applyAdjustments?: boolean

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReconciliationItemDto)
  items: ReconciliationItemDto[]
}
