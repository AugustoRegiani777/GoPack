import { ArrayMinSize, IsArray, IsBoolean, IsDateString, IsEnum, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator'
import { Type } from 'class-transformer'

export enum ReservationChannelEnum {
  GOPACK_WEB = 'GOPACK_WEB',
  GOBONDI = 'GOBONDI',
  GOPREMIUM = 'GOPREMIUM',
  GOFURGO = 'GOFURGO',
}

export enum ReservationStatusEnum {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export enum DeliveryModeEnum {
  HOME = 'HOME',
  PICKUP = 'PICKUP',
  LAST_STOP = 'LAST_STOP',
  VAN = 'VAN',
}

export class ReservationItemDto {
  @IsString()
  itemId: string

  @Type(() => Number)
  @IsInt()
  @Min(1)
  qty: number
}

export class CreateReservationDto {
  @IsOptional()
  @IsString()
  customerId?: string

  @IsOptional()
  @IsString()
  customerName?: string

  @IsEnum(ReservationChannelEnum)
  channel: ReservationChannelEnum

  @IsEnum(DeliveryModeEnum)
  deliveryMode: DeliveryModeEnum

  @IsOptional()
  @IsString()
  locationId?: string

  @IsDateString()
  startDate: string

  @IsDateString()
  endDate: string

  @IsOptional()
  @IsString()
  note?: string

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReservationItemDto)
  items: ReservationItemDto[]
}


export class UpdateReservationDto {
  @IsOptional()
  @IsDateString()
  endDate?: string

  @IsOptional()
  @IsEnum(ReservationStatusEnum)
  status?: ReservationStatusEnum

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReservationItemDto)
  items?: ReservationItemDto[]

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  force?: boolean
}
