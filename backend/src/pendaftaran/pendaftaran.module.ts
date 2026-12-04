import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pendaftaran } from './pendaftaran.entity';
import { Peserta } from '../peserta/peserta.entity';
import { Akun } from '../akun/akun.entity';
import { PendaftaranService } from './pendaftaran.service';
import { PendaftaranController } from './pendaftaran.controller';
import { NimCounter } from './nim-counter.entity';
import { PembayaranModule } from '../pembayaran/pembayaran.module';
import { PeriodeModule } from '../periode/periode.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Pendaftaran, Peserta, Akun, NimCounter]),
    forwardRef(() => PembayaranModule),
    PeriodeModule,
  ],
  providers: [PendaftaranService],
  controllers: [PendaftaranController],
  exports: [PendaftaranService, forwardRef(() => PembayaranModule)],
})
export class PendaftaranModule {}
