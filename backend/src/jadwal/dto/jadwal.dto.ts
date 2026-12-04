import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';
import { HariEnum } from '../jadwal-instruktur.entity';

const JAM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export class BuatJadwalInstrukturDto {
  @IsEnum(HariEnum, { message: 'Hari tidak valid' })
  hari!: HariEnum;

  @IsString()
  @Matches(JAM_REGEX, { message: 'Format jam_mulai harus HH:mm' })
  jam_mulai!: string;

  @IsString()
  @Matches(JAM_REGEX, { message: 'Format jam_selesai harus HH:mm' })
  jam_selesai!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  kuota?: number;
}

export class UpdateJadwalInstrukturDto {
  @IsOptional()
  @IsEnum(HariEnum)
  hari?: HariEnum;

  @IsOptional()
  @IsString()
  @Matches(JAM_REGEX, { message: 'Format jam_mulai harus HH:mm' })
  jam_mulai?: string;

  @IsOptional()
  @IsString()
  @Matches(JAM_REGEX, { message: 'Format jam_selesai harus HH:mm' })
  jam_selesai?: string;

  @IsOptional()
  aktif?: boolean;
}

export class TambahKuotaDto {
  @IsInt()
  @Min(1)
  tambahan!: number;
}

export class PilihJadwalPrivatDto {
  @IsInt()
  pendaftaran_id!: number;

  @IsInt()
  jadwal_id!: number;
}

export class BuatJadwalPPKTDto {
  @IsInt()
  id_kelas!: number;

  @IsInt()
  instruktur_id!: number;

  @IsEnum(HariEnum, { message: 'Hari tidak valid' })
  hari!: HariEnum;

  @IsString()
  @Matches(JAM_REGEX, { message: 'Format jam_mulai harus HH:mm' })
  jam_mulai!: string;

  @IsString()
  @Matches(JAM_REGEX, { message: 'Format jam_selesai harus HH:mm' })
  jam_selesai!: string;
}

export class UpdateJadwalPPKTDto {
  @IsOptional()
  @IsInt()
  instruktur_id?: number;

  @IsOptional()
  @IsEnum(HariEnum)
  hari?: HariEnum;

  @IsOptional()
  @IsString()
  @Matches(JAM_REGEX, { message: 'Format jam_mulai harus HH:mm' })
  jam_mulai?: string;

  @IsOptional()
  @IsString()
  @Matches(JAM_REGEX, { message: 'Format jam_selesai harus HH:mm' })
  jam_selesai?: string;

  @IsOptional()
  aktif?: boolean;
}