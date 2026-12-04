import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  IsUrl,
  IsNumber,
} from 'class-validator';

export class UploadMateriDto {
  @IsNumber()
  kelas_id!: number;

  @IsString()
  @IsNotEmpty()
  judul!: string;

  @IsOptional() @IsString() deskripsi?: string;
  @IsOptional() @IsUrl() file_url?: string;
  @IsOptional() @IsUrl() link_url?: string;
  @IsOptional() @IsInt() pertemuan_ke?: number;
}
