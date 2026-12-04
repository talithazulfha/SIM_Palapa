import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pembayaran } from './pembayaran.entity';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';
import { Peserta } from '../peserta/peserta.entity';
import { Akun } from '../akun/akun.entity';
import { KwitansiCounter } from './kwitansi-counter.entity';
import { Tarif } from '../tarif/tarif.entity';
import { PembayaranService } from './pembayaran.service';
import { PembayaranController } from './pembayaran.controller';
import { PendaftaranModule } from '../pendaftaran/pendaftaran.module'; 
import { TarifService } from '../tarif/tarif.service';
import { InstrukturPendaftaran } from '../instruktur/instruktur-pendaftaran.entity';
import { Pertemuan } from '../pertemuan/pertemuan.entity';
import { MidtransService } from './midtrans.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Pembayaran, Pendaftaran, Peserta, Akun, KwitansiCounter, Tarif, InstrukturPendaftaran, Pertemuan]),
    forwardRef(() => PendaftaranModule),
  ],
  providers: [PembayaranService, TarifService, MidtransService],
  controllers: [PembayaranController],
  exports: [PembayaranService],
})
export class PembayaranModule {}