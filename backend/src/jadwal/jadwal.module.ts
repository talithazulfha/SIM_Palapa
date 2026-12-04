import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JadwalInstruktur } from './jadwal-instruktur.entity';
import { BookingPrivat } from './booking-privat.entity';
import { JadwalPPKT } from './jadwal-ppkt.entity';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';
import { Instruktur } from '../instruktur/instruktur.entity';
import { JadwalService } from './jadwal.service';
import { JadwalController } from './jadwal.controller';
import { InstrukturModule } from '../instruktur/instruktur.module';
import { PembayaranModule } from '../pembayaran/pembayaran.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      JadwalInstruktur,
      BookingPrivat,
      JadwalPPKT,
      Pendaftaran,
      Instruktur,
    ]),
    InstrukturModule,
    forwardRef(() => PembayaranModule),
  ],
  controllers: [JadwalController],
  providers: [JadwalService],
  exports: [JadwalService],
})
export class JadwalModule {}