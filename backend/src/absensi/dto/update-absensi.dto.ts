import { IsArray, IsEnum, IsInt, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { StatusKehadiran } from '../absensi-ppkt.entity';

export class AbsensiItemDto {
  @IsInt()
  pendaftaran_id!: number;

  @IsEnum(StatusKehadiran)
  status!: StatusKehadiran;
}

export class UpdateAbsensiPPKTDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AbsensiItemDto)
  updates!: AbsensiItemDto[];
}