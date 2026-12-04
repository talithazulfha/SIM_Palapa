import { IsNotEmpty, IsString } from 'class-validator';

export class CreatePimpinanAkunDto {
  @IsString()
  @IsNotEmpty()
  nama!: string;

  @IsString()
  @IsNotEmpty()
  no_hp!: string;

  @IsString()
  @IsNotEmpty()
  nik!: string;
}
