import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pertemuan } from './pertemuan.entity';
import { AbsensiPPKT } from '../absensi/absensi-ppkt.entity';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';
import { Instruktur } from '../instruktur/instruktur.entity';
import { InstrukturKelas } from '../instruktur/instruktur-kelas.entity';
import { InstrukturPendaftaran } from '../instruktur/instruktur-pendaftaran.entity';
import { Akun } from '../akun/akun.entity';
import { PertemuanService } from './pertemuan.service';
import { PertemuanController } from './pertemuan.controller';
import { InstrukturService } from '../instruktur/instruktur.service';
import { PembayaranModule } from '../pembayaran/pembayaran.module';
import { JadwalModule } from '../jadwal/jadwal.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Pertemuan, AbsensiPPKT, Pendaftaran, Instruktur, InstrukturKelas, InstrukturPendaftaran, Akun]),
    forwardRef(() => PembayaranModule),
    JadwalModule,
  ],
  providers: [PertemuanService, InstrukturService],
  controllers: [PertemuanController],
  exports: [PertemuanService, TypeOrmModule],
})
export class PertemuanModule {}