import { IsOptional, IsString, IsIn, IsDateString } from 'class-validator';

export class UpdateBiodataDto {
  @IsOptional() @IsString()
  tempat_lahir?: string;

  @IsOptional() @IsDateString()
  tanggal_lahir?: string;

  @IsOptional() @IsIn(['L', 'P'])
  jenis_kelamin?: 'L' | 'P';

  @IsOptional() @IsString()
  asal_sekolah?: string;

  @IsOptional() @IsString()
  alamat?: string;

  @IsOptional() @IsString()
  nama_ayah?: string;

  @IsOptional() @IsString()
  nama_ibu?: string;
}