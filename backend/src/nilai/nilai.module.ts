import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NilaiPeserta } from './nilai-peserta.entity';
import { KomponenNilai } from './komponen-nilai.entity';
import { PeriodePenilaianPPKT } from './periode-penilaian-ppkt.entity';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';
import { Instruktur } from '../instruktur/instruktur.entity';
import { InstrukturKelas } from '../instruktur/instruktur-kelas.entity';
import { InstrukturPendaftaran } from '../instruktur/instruktur-pendaftaran.entity';
import { Kelas } from '../kelas/kelas.entity';
import { NilaiService } from './nilai.service';
import { NilaiController } from './nilai.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      NilaiPeserta,
      KomponenNilai,
      PeriodePenilaianPPKT,
      Pendaftaran,
      Instruktur,
      InstrukturKelas,
      InstrukturPendaftaran,
      Kelas,
    ]),
  ],
  providers: [NilaiService],
  controllers: [NilaiController],
  exports: [NilaiService, TypeOrmModule],
})
export class NilaiModule {}
