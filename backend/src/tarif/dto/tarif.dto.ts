import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { JenisPembayaran } from '../../pembayaran/pembayaran.entity';
import { JenisProgram } from '../../pendaftaran/pendaftaran.entity';

export class CreateTarifDto {
  @IsEnum(JenisProgram)
  program!: JenisProgram;

  @IsEnum(JenisPembayaran)
  jenis!: JenisPembayaran;

  @IsInt()
  @Min(0)
  nominal!: number;

  @IsOptional()
  @IsString()
  keterangan?: string;
}

export class UpdateTarifDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  nominal?: number;

  @IsOptional()
  @IsString()
  keterangan?: string;

  @IsOptional()
  aktif?: boolean;
}
