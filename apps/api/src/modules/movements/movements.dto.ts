import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator'
import { Type } from 'class-transformer'

export enum MovementReasonEnum {
  PURCHASE = 'PURCHASE',
  TRANSFER = 'TRANSFER',
  RESERVATION_OUT = 'RESERVATION_OUT',
  RESERVATION_RETURN = 'RESERVATION_RETURN',
  ADJUSTMENT = 'ADJUSTMENT',
  DAMAGE = 'DAMAGE',
  LOSS = 'LOSS',
}

export enum TenureTypeEnum {
  GOPACK = 'GOPACK',
  CLIENTE = 'CLIENTE',
  GOBONDI1 = 'GOBONDI1',
  GOBONDI2 = 'GOBONDI2',
  GOFURGO_VAN01 = 'GOFURGO_VAN01',
  GOFURGO_VAN02 = 'GOFURGO_VAN02',
  GOFURGO_VAN03 = 'GOFURGO_VAN03',
  GOFURGO_VAN04 = 'GOFURGO_VAN04',
  GOFURGO_VAN05 = 'GOFURGO_VAN05',
}

export class CreateMovementDto {
  @IsString()
  itemId: string

  @Type(() => Number)
  @IsInt()
  @Min(1)
  qty: number

  @IsEnum(MovementReasonEnum)
  reason: MovementReasonEnum

  @IsOptional()
  @IsString()
  fromLocationId?: string

  @IsOptional()
  @IsString()
  toLocationId?: string

  @IsOptional()
  @IsEnum(TenureTypeEnum)
  tenureType?: TenureTypeEnum

  @IsOptional()
  @IsString()
  tenureRef?: string

  @IsOptional()
  @IsString()
  note?: string
}
