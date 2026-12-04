import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SertifikatController } from './sertifikat.controller';
import { SertifikatService } from './sertifikat.service';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';
import { NilaiPeserta } from '../nilai/nilai-peserta.entity';
import { Pertemuan } from '../pertemuan/pertemuan.entity';
import { AbsensiPPKT } from '../absensi/absensi-ppkt.entity';
import { Akun } from '../akun/akun.entity';
import { SertifikatCounter } from './sertifikat-counter.entity';
import { PembayaranModule } from '../pembayaran/pembayaran.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Pendaftaran, NilaiPeserta, Pertemuan, AbsensiPPKT, Akun, SertifikatCounter]),
    forwardRef(() => PembayaranModule),
  ],
  controllers: [SertifikatController],
  providers: [SertifikatService],
})
export class SertifikatModule {}