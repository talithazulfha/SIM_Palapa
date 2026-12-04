import { IsOptional, IsString } from 'class-validator';

export class UpdateDokumenDto {
  @IsOptional()
  @IsString()
  ktp_url?: string;

  @IsOptional()
  @IsString()
  kk_url?: string;

  @IsOptional()
  @IsString()
  ijazah_url?: string;

  @IsOptional()
  @IsString()
  pas_foto_url?: string;
}