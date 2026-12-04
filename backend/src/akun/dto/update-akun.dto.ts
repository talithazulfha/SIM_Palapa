import { IsOptional, IsString } from 'class-validator';

export class UpdateAkunDto {
  @IsOptional()
  @IsString()
  nama?: string;

  @IsOptional()
  @IsString()
  no_hp?: string;

  @IsOptional()
  @IsString()
  nik?: string;
}
