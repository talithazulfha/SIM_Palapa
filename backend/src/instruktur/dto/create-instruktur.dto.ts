import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateInstrukturDto {
  @IsString()
  @IsNotEmpty()
  nama!: string;

  @IsString()
  @IsNotEmpty()
  no_hp!: string;

  @IsString()
  @IsOptional()
  nik?: string;
}
