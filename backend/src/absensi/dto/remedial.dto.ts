import { IsInt, IsOptional, IsString } from 'class-validator';

export class TugaskanRemedialDto {
  @IsInt()
  pendaftaran_id!: number;

  @IsInt()
  kelas_id!: number;

  @IsInt()
  instruktur_id!: number;

  @IsOptional()
  @IsString()
  catatan?: string;
}

export class InputAbsensiRemedialDto {
  @IsOptional()
  @IsString()
  tanggal?: string;

  @IsOptional()
  @IsString()
  catatan?: string;
}