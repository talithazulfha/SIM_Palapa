import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Instruktur } from './instruktur.entity';
import { InstrukturKelas } from './instruktur-kelas.entity';
import { InstrukturPendaftaran } from './instruktur-pendaftaran.entity';
import { Akun } from '../akun/akun.entity';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';
import { InstrukturService } from './instruktur.service';
import { InstrukturController } from './instruktur.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Instruktur,
      InstrukturKelas,
      InstrukturPendaftaran,
      Akun,
      Pendaftaran,
    ]),
  ],
  providers: [InstrukturService],
  controllers: [InstrukturController],
  exports: [InstrukturService, TypeOrmModule],
})
export class InstrukturModule {}
