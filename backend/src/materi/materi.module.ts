import { Module } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Materi } from './materi.entity';
import { Instruktur } from '../instruktur/instruktur.entity';
import { Pendaftaran, JenisProgram } from '../pendaftaran/pendaftaran.entity';
import { Pertemuan } from '../pertemuan/pertemuan.entity';
import { InstrukturPendaftaran } from '../instruktur/instruktur-pendaftaran.entity';
import { InstrukturKelas } from '../instruktur/instruktur-kelas.entity';
import { Pembayaran } from '../pembayaran/pembayaran.entity';
import { MateriService } from './materi.service';
import { MateriController } from './materi.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Materi,
      Instruktur,
      Pendaftaran,
      Pertemuan,
      InstrukturPendaftaran,
      InstrukturKelas,
      Pembayaran,
    ]),
  ],
  providers: [MateriService],
  controllers: [MateriController],
  exports: [MateriService, TypeOrmModule],
})
export class MateriModule {}
