import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Akun } from './akun.entity';
import { Peserta } from '../peserta/peserta.entity';
import { Instruktur } from '../instruktur/instruktur.entity';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';
import { Pembayaran } from '../pembayaran/pembayaran.entity';
import { AbsensiPPKT } from '../absensi/absensi-ppkt.entity';
import { NilaiPeserta } from '../nilai/nilai-peserta.entity';
import { Pertemuan } from '../pertemuan/pertemuan.entity';
import { AkunService } from './akun.service';
import { AkunController } from './akun.controller';

@Module({
  imports: [TypeOrmModule.forFeature([
    Akun, Peserta, Instruktur,
    Pendaftaran, Pembayaran, AbsensiPPKT, NilaiPeserta, Pertemuan,
  ])],
  providers: [AkunService],
  controllers: [AkunController],
  exports: [AkunService, TypeOrmModule],
})
export class AkunModule {}