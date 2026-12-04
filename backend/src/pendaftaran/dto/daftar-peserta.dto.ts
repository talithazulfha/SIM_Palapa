import { IsString, IsNotEmpty, IsEnum, IsOptional, IsIn, IsDateString, Length, Matches } from 'class-validator';
import { JenisProgram } from '../pendaftaran.entity';

export class DaftarPesertaDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama wajib diisi' })
  nama!: string;

  @IsString()
  @IsNotEmpty({ message: 'No. HP wajib diisi' })
  no_hp!: string;

  @IsString()
  @IsNotEmpty({ message: 'NIK wajib diisi' })
  @Length(16, 16, { message: 'NIK harus 16 digit' })
  @Matches(/^[0-9]+$/, { message: 'NIK hanya boleh berisi angka' })
  nik!: string;

  @IsEnum(JenisProgram, { message: 'Program tidak valid' })
  program!: JenisProgram;

  // --- Data diri lengkap ---
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Tempat lahir wajib diisi' })
  tempat_lahir?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Tanggal lahir tidak valid' })
  tanggal_lahir?: string;

  @IsOptional()
  @IsIn(['L', 'P'], { message: 'Jenis kelamin tidak valid' })
  jenis_kelamin?: 'L' | 'P';

  @IsOptional()
  @IsString()
  asal_sekolah?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Alamat wajib diisi' })
  alamat?: string;

  @IsOptional()
  @IsString()
  nama_ayah?: string;

  @IsOptional()
  @IsString()
  nama_ibu?: string;
}