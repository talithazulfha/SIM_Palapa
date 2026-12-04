import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';

dotenv.config();

import { Akun, Role } from './akun/akun.entity';
import { Kelas, JenisProgramKelas } from './kelas/kelas.entity';
import { NimCounter } from './pendaftaran/nim-counter.entity';
import { KwitansiCounter } from './pembayaran/kwitansi-counter.entity';
import { SertifikatCounter } from './sertifikat/sertifikat-counter.entity';
import { Peserta } from './peserta/peserta.entity';
import { Instruktur } from './instruktur/instruktur.entity';
import { InstrukturKelas } from './instruktur/instruktur-kelas.entity';
import { Pendaftaran } from './pendaftaran/pendaftaran.entity';
import { Pembayaran } from './pembayaran/pembayaran.entity';
import { Pertemuan } from './pertemuan/pertemuan.entity';
import { AbsensiPPKT } from './absensi/absensi-ppkt.entity';
import { Materi } from './materi/materi.entity';
import { KomponenNilai } from './nilai/komponen-nilai.entity';
import { NilaiPeserta } from './nilai/nilai-peserta.entity';

const AppDataSource = new DataSource({
  type    : 'postgres',
  host    : process.env.DB_HOST     || 'localhost',
  port    : Number(process.env.DB_PORT) || 5432,
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || '123456',
  database: process.env.DB_NAME     || 'sipalapa_db',
  entities: [
    Akun, Peserta, Instruktur, InstrukturKelas, Kelas,
    NimCounter, KwitansiCounter, SertifikatCounter,
    Pendaftaran, Pembayaran, Pertemuan, AbsensiPPKT,
    Materi, KomponenNilai, NilaiPeserta,
  ],
  synchronize: true, 
});

async function seed() {
  console.log('🔌 Connecting to database...');
  await AppDataSource.initialize();
  console.log('✅ Connected!\n');

  const akunRepo = AppDataSource.getRepository(Akun);
  const adminAda = await akunRepo.findOne({ where: { username: 'admin' } });

  if (adminAda) {
    console.log('⚠️  Akun admin sudah ada, skip.');
  } else {
    const hash = await bcrypt.hash('admin123', 10);
    const admin = akunRepo.create({
      username    : 'admin',
      password_hash: hash,
      role        : Role.ADMIN,
      nama        : 'Administrator LKP Palapa Computer',
      no_hp       : '08000000000',
      status_aktif: true,
    });
    await akunRepo.save(admin);
    console.log('✅ Akun admin dibuat.');
    console.log('   Username : admin');
    console.log('   Password : admin123');
    console.log('   ⚠️  Segera ganti password setelah login pertama!\n');
  }

  const kelasRepo = AppDataSource.getRepository(Kelas);
  const kelasCount = await kelasRepo.count();

  if (kelasCount > 0) {
    console.log(`⚠️  Kelas sudah ada (${kelasCount} data), skip.`);
  } else {
    const kelasList = [
      { nama: 'Microsoft Access',      jenis_program: JenisProgramKelas.PPKT },
      { nama: 'Desain Grafis',         jenis_program: JenisProgramKelas.PPKT },
      { nama: 'Bahasa Inggris',        jenis_program: JenisProgramKelas.PPKT },
      { nama: 'Matematika',            jenis_program: JenisProgramKelas.PPKT },
    ];
    for (const m of kelasList) {
      await kelasRepo.save(kelasRepo.create({ ...m, aktif: true }));
    }
    console.log(`✅ ${kelasList.length} kelas berhasil di-seed.\n`);
  }

  const nimRepo = AppDataSource.getRepository(NimCounter);
  const sertifikatRepo = AppDataSource.getRepository(SertifikatCounter);

  const nimCounters = [
    { tipe: 'nim_ppkt',   nomor_terakhir: 0    },
    { tipe: 'nim_privat', nomor_terakhir: 3000 },
  ];
  const sertifikatCounters = [
    { tipe: 'sertifikat_ppkt',   nomor_terakhir: 999 },
    { tipe: 'sertifikat_privat', nomor_terakhir: 999 },
  ];

  for (const c of nimCounters) {
    const ada = await nimRepo.findOne({ where: { tipe: c.tipe } });
    if (!ada) {
      await nimRepo.save(nimRepo.create(c));
      console.log(`✅ Counter "${c.tipe}" = ${c.nomor_terakhir}`);
    } else {
      console.log(`⚠️  Counter "${c.tipe}" sudah ada (${ada.nomor_terakhir}), skip.`);
    }
  }

  for (const c of sertifikatCounters) {
    const ada = await sertifikatRepo.findOne({ where: { tipe: c.tipe } });
    if (!ada) {
      await sertifikatRepo.save(sertifikatRepo.create(c));
      console.log(`✅ Counter "${c.tipe}" = ${c.nomor_terakhir}`);
    } else {
      console.log(`⚠️  Counter "${c.tipe}" sudah ada (${ada.nomor_terakhir}), skip.`);
    }
  }

  console.log('\n🎉 Seed selesai!');
  console.log('   Login dengan: POST /api/auth/login');
  console.log('   Body: { "username": "admin", "password": "admin123" }');

  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('❌ Seed error:', err);
  process.exit(1);
});
