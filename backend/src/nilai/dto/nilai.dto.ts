import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { JenisProgram } from '../../pendaftaran/pendaftaran.entity';

export class TambahKomponenDto {
  @IsInt() @IsNotEmpty() id_kelas!: number;
  @IsEnum(JenisProgram) program!: JenisProgram;
  @IsString() @IsNotEmpty() nama_komponen!: string;
  @IsNumber() @Min(0) @Max(100) bobot!: number;
}

export class UpdateKomponenDto {
  @IsOptional() @IsString() @IsNotEmpty() nama_komponen?: string;
  @IsOptional() @IsNumber() @Min(0) @Max(100) bobot?: number;
}

export class SimpanNilaiItemDto {
  @IsInt() @IsNotEmpty() komponen_id!: number;
  @IsNumber() @Min(0) @Max(100) nilai_angka!: number;
}

export class SimpanNilaiBulkDto {
  @IsInt() @IsNotEmpty() pendaftaran_id!: number;
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SimpanNilaiItemDto)
  items!: SimpanNilaiItemDto[];
  @IsOptional() @IsInt() instruktur_id?: number;
}

export class BukaEditNilaiDto {
  @IsInt() @IsNotEmpty() pendaftaran_id!: number;
  @IsInt() @IsNotEmpty() kelas_id!: number;
}

export class FinalisasiNilaiDto {
  @IsInt() @IsNotEmpty() pendaftaran_id!: number;
  @IsInt() @IsNotEmpty() kelas_id!: number;
}

export class BuatPeriodePenilaianDto {
  @IsString() @IsNotEmpty() nama_periode!: string;
  @IsOptional() @IsString() tanggal_buka?: string;
  @IsOptional() @IsString() tanggal_tutup?: string;
}

export class RejectNilaiDto {
  @IsString()
  @IsNotEmpty()
  catatan!: string;
}
