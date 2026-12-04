import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';

import { Akun } from './akun/akun.entity';
import { Peserta } from './peserta/peserta.entity';
import { Instruktur } from './instruktur/instruktur.entity';
import { InstrukturKelas } from './instruktur/instruktur-kelas.entity';
import { InstrukturPendaftaran } from './instruktur/instruktur-pendaftaran.entity';
import { Kelas } from './kelas/kelas.entity';
import { Pendaftaran } from './pendaftaran/pendaftaran.entity';
import { NimCounter } from './pendaftaran/nim-counter.entity';
import { Pembayaran } from './pembayaran/pembayaran.entity';
import { KwitansiCounter } from './pembayaran/kwitansi-counter.entity';
import { SertifikatCounter } from './sertifikat/sertifikat-counter.entity';
import { Pertemuan } from './pertemuan/pertemuan.entity';
import { AbsensiPPKT } from './absensi/absensi-ppkt.entity';
import { Materi } from './materi/materi.entity';
import { KomponenNilai } from './nilai/komponen-nilai.entity';
import { NilaiPeserta } from './nilai/nilai-peserta.entity';
import { PeriodePenilaianPPKT } from './nilai/periode-penilaian-ppkt.entity';
import { Tarif } from './tarif/tarif.entity';
import { PeriodePendaftaran } from './periode/periode.entity';
import { JadwalInstruktur } from './jadwal/jadwal-instruktur.entity';
import { BookingPrivat } from './jadwal/booking-privat.entity';
import { JadwalPPKT } from './jadwal/jadwal-ppkt.entity';
import { PenugasanRemedial } from './absensi/penugasan-remedial.entity';

import { AuthModule } from './auth/auth.module';
import { AkunModule } from './akun/akun.module';
import { PesertaModule } from './peserta/peserta.module';
import { InstrukturModule } from './instruktur/instruktur.module';
import { KelasModule } from './kelas/kelas.module';
import { PendaftaranModule } from './pendaftaran/pendaftaran.module';
import { PembayaranModule } from './pembayaran/pembayaran.module';
import { PertemuanModule } from './pertemuan/pertemuan.module';
import { AbsensiModule } from './absensi/absensi.module';
import { MateriModule } from './materi/materi.module';
import { NilaiModule } from './nilai/nilai.module';
import { SertifikatModule } from './sertifikat/sertifikat.module';
import { LaporanModule } from './laporan/laporan.module';
import { TarifModule } from './tarif/tarif.module';
import { PeriodeModule } from './periode/periode.module';
import { JadwalModule } from './jadwal/jadwal.module';

import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';

const ALL_ENTITIES = [
  Akun,
  Peserta,
  Instruktur,
  InstrukturKelas,
  InstrukturPendaftaran,
  Kelas,
  Pendaftaran,
  NimCounter,
  Pembayaran,
  KwitansiCounter,
  SertifikatCounter,
  Pertemuan,
  AbsensiPPKT,
  Materi,
  KomponenNilai,
  NilaiPeserta,
  PeriodePenilaianPPKT,
  Tarif,
  PeriodePendaftaran,
  JadwalInstruktur,
  BookingPrivat,
  JadwalPPKT,
  PenugasanRemedial,
];

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 5432),
        username: config.get('DB_USERNAME', 'postgres'),
        password: config.get('DB_PASSWORD', 'postgres'),
        database: config.get('DB_NAME', 'sipalapa_db'),
        entities: ALL_ENTITIES,
        synchronize: true,
        logging: config.get('NODE_ENV') === 'development',
      }),
    }),

    AuthModule,
    AkunModule,
    PesertaModule,
    InstrukturModule,
    KelasModule,
    PendaftaranModule,
    PembayaranModule,
    PertemuanModule,
    AbsensiModule,
    MateriModule,
    NilaiModule,
    SertifikatModule,
    LaporanModule,
    TarifModule,
    PeriodeModule,
    JadwalModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}