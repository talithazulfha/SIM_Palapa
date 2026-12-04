import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';
import { Pembayaran } from '../pembayaran/pembayaran.entity';
import { InstrukturPendaftaran } from '../instruktur/instruktur-pendaftaran.entity';
import { LaporanService } from './laporan.service';
import { LaporanController } from './laporan.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Pendaftaran, Pembayaran, InstrukturPendaftaran])],
  providers: [LaporanService],
  controllers: [LaporanController],
  exports: [LaporanService],
})
export class LaporanModule {}