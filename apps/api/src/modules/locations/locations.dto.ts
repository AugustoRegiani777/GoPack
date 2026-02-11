import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator'

export enum LocationTypeEnum {
  DEPOT = 'DEPOT',
  VAN = 'VAN',
}

export class CreateLocationDto {
  @IsString()
  @IsNotEmpty()
  name: string

  @IsEnum(LocationTypeEnum)
  type: LocationTypeEnum

  @IsOptional()
  @IsString()
  code?: string

  @IsOptional()
  @IsBoolean()
  active?: boolean
}

export class UpdateLocationDto {
  @IsOptional()
  @IsString()
  name?: string

  @IsOptional()
  @IsEnum(LocationTypeEnum)
  type?: LocationTypeEnum

  @IsOptional()
  @IsString()
  code?: string

  @IsOptional()
  @IsBoolean()
  active?: boolean
}
