import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { JenisProgramKelas } from '../kelas.entity';

export class CreateKelasDto {
  @IsString()
  @IsNotEmpty()
  nama!: string;

  @IsEnum(JenisProgramKelas)
  jenis_program!: JenisProgramKelas;
}
