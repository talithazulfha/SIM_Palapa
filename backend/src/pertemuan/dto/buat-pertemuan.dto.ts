import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { StatusKehadiranPrivat } from '../pertemuan.entity';

export class BuatPertemuanPPKTDto {
  @IsInt() @IsNotEmpty() kelas_id!: number;
  @IsInt() @IsNotEmpty() instruktur_id!: number;
  @IsOptional() @IsDateString() tanggal?: string;
  @IsOptional() @IsString() catatan?: string;
}

export class BuatPertemuanPrivatDto {
  @IsInt() @IsNotEmpty() pendaftaran_id!: number;
  @IsInt() @IsNotEmpty() kelas_id!: number;
  @IsInt() @IsNotEmpty() instruktur_id!: number;
  @IsOptional() @IsDateString() tanggal?: string;
  @IsOptional() @IsString() catatan?: string;
  // Default HADIR kalau gak diisi. Kalau IZIN/SAKIT/BATAL, pertemuan ini
  // dicatat sebagai log tapi TIDAK mengurangi kuota 24x pertemuan peserta.
  @IsOptional() @IsEnum(StatusKehadiranPrivat) status_kehadiran?: StatusKehadiranPrivat;
}

