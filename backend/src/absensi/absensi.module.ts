import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AbsensiPPKT } from './absensi-ppkt.entity';
import { PenugasanRemedial } from './penugasan-remedial.entity';
import { Pertemuan } from '../pertemuan/pertemuan.entity';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';
import { AbsensiController } from './absensi.controller';
import { RemedialController } from './remedial.controller';
import { RemedialService } from './remedial.service';
import { InstrukturModule } from '../instruktur/instruktur.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([AbsensiPPKT, PenugasanRemedial, Pertemuan, Pendaftaran]),
    InstrukturModule,
  ],
  controllers: [AbsensiController, RemedialController],
  providers: [RemedialService],
  exports: [TypeOrmModule],
})
export class AbsensiModule {}