import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { JenisPembayaran } from '../pembayaran.entity';

export class InputPembayaranDto {
  @IsInt()
  pendaftaran_id!: number;

  @IsEnum(JenisPembayaran)
  jenis!: JenisPembayaran;

  @IsInt()
  @Min(1)
  nominal!: number;

  @IsOptional()
  @IsString()
  bulan_tagihan?: string;

  @IsOptional()
  @IsString()
  catatan?: string;

  @IsOptional()
  @IsString()
  bukti_url?: string;
}