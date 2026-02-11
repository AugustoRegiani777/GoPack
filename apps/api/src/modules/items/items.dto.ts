import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator'

export class CreateItemDto {
  @IsString()
  @IsNotEmpty()
  name: string

  @IsOptional()
  @IsString()
  unit?: string

  @IsOptional()
  @IsBoolean()
  active?: boolean
}

export class UpdateItemDto {
  @IsOptional()
  @IsString()
  name?: string

  @IsOptional()
  @IsString()
  unit?: string

  @IsOptional()
  @IsBoolean()
  active?: boolean
}
