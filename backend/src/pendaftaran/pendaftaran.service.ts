import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, QueryFailedError, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';

import {
  Pendaftaran,
  JenisProgram,
  StatusPendaftaran,
} from './pendaftaran.entity';
import { Peserta } from '../peserta/peserta.entity';
import { Akun, Role } from '../akun/akun.entity';
import { NimCounter } from './nim-counter.entity';
import { DaftarPesertaDto } from './dto/daftar-peserta.dto';
import { PembayaranService } from '../pembayaran/pembayaran.service';
import { PeriodeService } from '../periode/periode.service';
import { PeriodePendaftaran } from '../periode/periode.entity';

@Injectable()
export class PendaftaranService {
  constructor(
    @InjectRepository(Pendaftaran)
    private pendaftaranRepo: Repository<Pendaftaran>,
    @InjectRepository(Peserta) private pesertaRepo: Repository<Peserta>,
    @InjectRepository(Akun) private akunRepo: Repository<Akun>,
    @InjectRepository(NimCounter) private nimCounterRepo: Repository<NimCounter>,
    @Inject(forwardRef(() => PembayaranService))
    private pembayaranService: PembayaranService,
    private periodeService: PeriodeService,
    private dataSource: DataSource,
  ) {}

  async daftarPesertaBaru(
    dto: DaftarPesertaDto,
    berkas?: {
      ktp_url?: string;
      kk_url?: string;
      ijazah_url?: string;
      pas_foto_url?: string;
    },
  ): Promise<{
    pendaftaran_id: number;
    peserta_id: number;
    token_publik: string;
    is_peserta_baru: boolean;
  }> {
    // Cek Periode Pendaftaran Khusus PPKT
    let periodeAktif: PeriodePendaftaran | null = null;
    if (dto.program === JenisProgram.PPKT) {
      periodeAktif = await this.periodeService.findAktif(JenisProgram.PPKT);
      if (!periodeAktif) {
        throw new BadRequestException(
          'Pendaftaran program PPKT sedang ditutup atau belum ada periode aktif saat ini.',
        );
      }
    }

    // --- Cek NIK. NIK tetap UNIQUE di tabel akun (1 orang = 1 akun).
    // Kalau NIK sudah ada:
    //   - masih punya pendaftaran berjalan (menunggu_pembayaran / aktif) -> ditolak
    //   - semua pendaftarannya selesai / batal -> boleh daftar program lain,
    //     akun & peserta lama dipakai ulang, hanya dibuat Pendaftaran baru.
    let akunLama: Akun | null = null;
    let pesertaLama: Peserta | null = null;

    if (dto.nik) {
      akunLama = await this.akunRepo.findOne({ where: { nik: dto.nik } });
      if (akunLama) {
        pesertaLama = await this.pesertaRepo.findOne({
          where: { akun: { id_akun: akunLama.id_akun } },
          relations: ['akun'],
        });
        if (!pesertaLama) {
          // NIK dipakai akun non-peserta (admin/instruktur/pimpinan)
          throw new ConflictException('NIK sudah terdaftar');
        }

        const berjalan = await this.pendaftaranRepo.findOne({
          where: {
            peserta: { id_peserta: pesertaLama.id_peserta },
            status: In([
              StatusPendaftaran.MENUNGGU_PEMBAYARAN,
              StatusPendaftaran.AKTIF,
            ]),
          },
        });
        if (berjalan) {
          const ket =
            berjalan.status === StatusPendaftaran.AKTIF
              ? 'masih aktif'
              : 'masih menunggu pembayaran';
          throw new ConflictException(
            `NIK sudah terdaftar dan ${ket} di program ${berjalan.program.toUpperCase()}`,
          );
        }

        // Akun yang pernah diaktifkan lalu dinonaktifkan admin tidak boleh daftar lagi
        const pernahAktif = !akunLama.username.startsWith('pending_');
        if (pernahAktif && !akunLama.status_aktif) {
          throw new BadRequestException(
            'Akun dengan NIK ini dinonaktifkan. Silakan hubungi admin.',
          );
        }
      }
    }

    try {
      return await this.dataSource.transaction(async (manager) => {
        const akunRepo = manager.getRepository(Akun);
        const pesertaRepo = manager.getRepository(Peserta);
        const pendaftaranRepo = manager.getRepository(Pendaftaran);

        let peserta: Peserta;
        let isPesertaBaru: boolean;

        if (akunLama && pesertaLama) {
          // ---- Peserta lama daftar program lain: pakai ulang akun & peserta ----
          isPesertaBaru = false;

          // perbarui data kontak & biodata hanya jika diisi
          if (dto.nama) akunLama.nama = dto.nama;
          if (dto.no_hp) akunLama.no_hp = dto.no_hp;
          await akunRepo.save(akunLama);

          const ubah: Partial<Peserta> = {};
          if (dto.tempat_lahir) ubah.tempat_lahir = dto.tempat_lahir;
          if (dto.tanggal_lahir) ubah.tanggal_lahir = dto.tanggal_lahir as any;
          if (dto.jenis_kelamin) ubah.jenis_kelamin = dto.jenis_kelamin as any;
          if (dto.asal_sekolah) ubah.asal_sekolah = dto.asal_sekolah;
          if (dto.alamat) ubah.alamat = dto.alamat;
          if (dto.nama_ayah) ubah.nama_ayah = dto.nama_ayah;
          if (dto.nama_ibu) ubah.nama_ibu = dto.nama_ibu;
          if (berkas?.ktp_url) ubah.ktp_url = berkas.ktp_url;
          if (berkas?.kk_url) ubah.kk_url = berkas.kk_url;
          if (berkas?.ijazah_url) ubah.ijazah_url = berkas.ijazah_url;
          if (berkas?.pas_foto_url) ubah.pas_foto_url = berkas.pas_foto_url;

          peserta = await pesertaRepo.save(
            Object.assign(pesertaLama, ubah),
          );
        } else {
          // ---- Peserta baru: buat akun + peserta ----
          isPesertaBaru = true;

          const akunBaru = akunRepo.create({
            nama: dto.nama,
            no_hp: dto.no_hp,
            nik: dto.nik || undefined,
            role: Role.PESERTA,
            username: `pending_${Date.now()}`,
            password_hash: '',
            status_aktif: false,
          });
          const savedAkun = await akunRepo.save(akunBaru);

          peserta = await pesertaRepo.save(
            pesertaRepo.create({
              akun: savedAkun as any,
              tempat_lahir: dto.tempat_lahir || undefined,
              tanggal_lahir: dto.tanggal_lahir || undefined,
              jenis_kelamin: dto.jenis_kelamin || undefined,
              asal_sekolah: dto.asal_sekolah || undefined,
              alamat: dto.alamat || undefined,
              nama_ayah: dto.nama_ayah || undefined,
              nama_ibu: dto.nama_ibu || undefined,
              ktp_url: berkas?.ktp_url || undefined,
              kk_url: berkas?.kk_url || undefined,
              ijazah_url: berkas?.ijazah_url || undefined,
              pas_foto_url: berkas?.pas_foto_url || undefined,
            }),
          );
        }

        const pendaftaran = pendaftaranRepo.create({
          peserta,
          program: dto.program as JenisProgram,
          periode: periodeAktif || undefined,
          status: StatusPendaftaran.MENUNGGU_PEMBAYARAN,
          token_publik: randomUUID(),
        });
        const savedPendaftaran = await pendaftaranRepo.save(pendaftaran);

        await this.pembayaranService.buatTagihanAwalOtomatis(
          savedPendaftaran.id_pendaftaran,
          manager,
        );

        return {
          pendaftaran_id: savedPendaftaran.id_pendaftaran,
          peserta_id: peserta.id_peserta,
          token_publik: savedPendaftaran.token_publik,
          is_peserta_baru: isPesertaBaru,
        };
      });
    } catch (err) {
      if (err instanceof QueryFailedError) {
        const info = (err as any).detail || (err as any).message || '';
        // dua request bersamaan lolos cek di atas -> ditahan unique index DB
        if (/idx_pendaftaran_aktif_unik/i.test(info)) {
          throw new ConflictException(
            'Peserta ini masih memiliki pendaftaran yang sedang berjalan',
          );
        }
        if (/nik/i.test(info)) {
          throw new ConflictException('NIK sudah terdaftar');
        }
      }
      throw err;
    }
  }

  // Peserta yang SUDAH punya akun (login) menambah program baru.
  // Akun, biodata & berkas lama dipakai ulang -- tidak perlu isi form lagi,
  // hanya dibuat Pendaftaran baru + tagihan awalnya.
  async daftarProgramBaru(
    id_akun: number,
    program: JenisProgram,
  ): Promise<{
    pendaftaran_id: number;
    peserta_id: number;
    token_publik: string;
    is_peserta_baru: boolean;
  }> {
    if (!Object.values(JenisProgram).includes(program)) {
      throw new BadRequestException('Program tidak valid');
    }

    const peserta = await this.pesertaRepo.findOne({
      where: { akun: { id_akun } },
      relations: ['akun'],
    });
    if (!peserta) throw new NotFoundException('Data peserta tidak ditemukan');
    if (!peserta.akun.status_aktif) {
      throw new BadRequestException(
        'Akun dinonaktifkan. Silakan hubungi admin.',
      );
    }

    let periodeAktif: PeriodePendaftaran | null = null;
    if (program === JenisProgram.PPKT) {
      periodeAktif = await this.periodeService.findAktif(JenisProgram.PPKT);
      if (!periodeAktif) {
        throw new BadRequestException(
          'Pendaftaran program PPKT sedang ditutup atau belum ada periode aktif saat ini.',
        );
      }
    }

    const berjalan = await this.pendaftaranRepo.findOne({
      where: {
        peserta: { id_peserta: peserta.id_peserta },
        status: In([
          StatusPendaftaran.MENUNGGU_PEMBAYARAN,
          StatusPendaftaran.AKTIF,
        ]),
      },
    });
    if (berjalan) {
      const ket =
        berjalan.status === StatusPendaftaran.AKTIF
          ? 'masih aktif'
          : 'masih menunggu pembayaran';
      throw new ConflictException(
        `Kamu masih punya pendaftaran yang ${ket} di program ${berjalan.program.toUpperCase()}`,
      );
    }

    try {
      return await this.dataSource.transaction(async (manager) => {
        const pendaftaran = await manager.getRepository(Pendaftaran).save(
          manager.getRepository(Pendaftaran).create({
            peserta,
            program,
            periode: periodeAktif || undefined,
            status: StatusPendaftaran.MENUNGGU_PEMBAYARAN,
            token_publik: randomUUID(),
          }),
        );

        await this.pembayaranService.buatTagihanAwalOtomatis(
          pendaftaran.id_pendaftaran,
          manager,
        );

        return {
          pendaftaran_id: pendaftaran.id_pendaftaran,
          peserta_id: peserta.id_peserta,
          token_publik: pendaftaran.token_publik,
          is_peserta_baru: false,
        };
      });
    } catch (err) {
      if (
        err instanceof QueryFailedError &&
        /idx_pendaftaran_aktif_unik/i.test(
          (err as any).detail || (err as any).message || '',
        )
      ) {
        throw new ConflictException(
          'Peserta ini masih memiliki pendaftaran yang sedang berjalan',
        );
      }
      throw err;
    }
  }

  async aktivasiSetelahPembayaran(pendaftaran_id: number): Promise<{
    nomor_identitas: string;
    username: string;
    password_default: string;
  }> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: pendaftaran_id },
      relations: ['peserta', 'peserta.akun'],
    });

    if (!pendaftaran)
      throw new NotFoundException('Pendaftaran tidak ditemukan');
    if (pendaftaran.status !== StatusPendaftaran.MENUNGGU_PEMBAYARAN) {
      throw new BadRequestException(
        'Pendaftaran tidak dalam status menunggu pembayaran',
      );
    }

    const nomor_identitas =
      pendaftaran.program === JenisProgram.PPKT
        ? await this.generateNimPPKT()
        : await this.generateNimPrivat();

    const akun = pendaftaran.peserta.akun;

    // Akun baru (belum pernah diaktifkan) -> set username (dari NIM) + password default.
    // Akun lama (peserta daftar program kedua) -> JANGAN reset username/password;
    // login tetap pakai username pertama, NIM baru hanya untuk identitas program ini.
    const akunBelumPernahAktif = akun.username.startsWith('pending_');
    let username = akun.username;
    let password_default = '(password lama, tidak diubah)';

    if (akunBelumPernahAktif) {
      username = nomor_identitas.replace(/\./g, '');
      password_default = '123456';
      akun.username = username;
      akun.password_hash = await bcrypt.hash(password_default, 10);
      akun.wajib_ganti_password = true;
    }
    akun.status_aktif = true;
    await this.akunRepo.save(akun);

    pendaftaran.nomor_identitas = nomor_identitas;
    pendaftaran.status = StatusPendaftaran.AKTIF;
    await this.pendaftaranRepo.save(pendaftaran);

    return { nomor_identitas, username, password_default };
  }

  async findAll(program?: JenisProgram, status?: StatusPendaftaran) {
    const where: any = {};
    if (program) where.program = program;
    if (status) where.status = status;

    return this.pendaftaranRepo.find({
      where,
      relations: ['peserta', 'peserta.akun'],
      order: { tanggal_daftar: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Pendaftaran> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: id },
      relations: ['peserta', 'peserta.akun'],
    });
    if (!pendaftaran)
      throw new NotFoundException('Pendaftaran tidak ditemukan');
    return pendaftaran;
  }

  async findByToken(token_publik: string) {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { token_publik },
      relations: ['peserta', 'peserta.akun'],
    });
    if (!pendaftaran)
      throw new NotFoundException('Token tidak valid atau sudah kadaluarsa');
    return pendaftaran;
  }

  async findByPeserta(peserta_id: number) {
    return this.pendaftaranRepo.find({
      where: { peserta: { id_peserta: peserta_id } },
      relations: ['peserta', 'peserta.akun'],
      order: { tanggal_daftar: 'DESC', id_pendaftaran: 'DESC' }, // terbaru di indeks 0
    });
  }

  async ubahProgram(
    pendaftaran_id: number,
    programBaru: JenisProgram,
  ): Promise<Pendaftaran> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: pendaftaran_id },
      relations: ['peserta', 'peserta.akun', 'periode'],
    });
    if (!pendaftaran)
      throw new NotFoundException('Pendaftaran tidak ditemukan');

    if (pendaftaran.status !== StatusPendaftaran.AKTIF) {
      throw new BadRequestException(
        'Hanya pendaftaran berstatus aktif yang dapat diubah programnya',
      );
    }

    if (pendaftaran.sertifikat_generated) {
      throw new BadRequestException(
        'Sertifikat sudah diterbitkan, program tidak dapat diubah lagi',
      );
    }

    if (pendaftaran.program === programBaru) {
      throw new BadRequestException(
        `Peserta sudah terdaftar pada program ${programBaru.toUpperCase()}`,
      );
    }

    let periodeBaru: PeriodePendaftaran | null = null;
    if (programBaru === JenisProgram.PPKT) {
      periodeBaru = await this.periodeService.findAktif(JenisProgram.PPKT);
      if (!periodeBaru) {
        throw new BadRequestException(
          'Perubahan ke program PPKT hanya dapat dilakukan selama periode pendaftaran PPKT masih dibuka',
        );
      }
    }

    pendaftaran.program = programBaru;
    pendaftaran.periode = periodeBaru as any;

    const nomorBaru =
      programBaru === JenisProgram.PPKT
        ? await this.generateNimPPKT()
        : await this.generateNimPrivat();

    pendaftaran.nomor_identitas = nomorBaru;

    await this.pendaftaranRepo.save(pendaftaran);
    return this.findOne(pendaftaran_id);
  }

  async updateDataPeserta(
    pendaftaran_id: number,
    data: { nama?: string; no_hp?: string; nik?: string },
  ) {
    const pendaftaran = await this.findOne(pendaftaran_id);
    const akun = pendaftaran.peserta.akun;

    if (data.nama) akun.nama = data.nama;
    if (data.no_hp) akun.no_hp = data.no_hp;
    if (data.nik) akun.nik = data.nik;

    await this.akunRepo.save(akun);
    return this.findOne(pendaftaran_id);
  }

  // --- Generator NIM, murni milik module pendaftaran, tabelnya sendiri
  // (nim_counter) -- tidak numpang tabel nomor bersama.
  private async incrementNimCounter(tipe: string, startFrom = 0): Promise<number> {
    return this.dataSource.transaction(async (em) => {
      let row = await em.findOne(NimCounter, {
        where: { tipe },
        lock: { mode: 'pessimistic_write' },
      });
      if (!row) {
        row = em.create(NimCounter, { tipe, nomor_terakhir: startFrom });
      }
      row.nomor_terakhir += 1;
      await em.save(NimCounter, row);
      return row.nomor_terakhir;
    });
  }

  private async generateNimPPKT(): Promise<string> {
    const urut = await this.incrementNimCounter('nim_ppkt', 0);
    const now  = new Date();
    const yy   = now.getFullYear().toString().slice(-2);
    const mm   = String(now.getMonth() + 1).padStart(2, '0');
    return `${yy}.${mm}.001.${urut}`;
  }

  private async generateNimPrivat(): Promise<string> {
    const urut = await this.incrementNimCounter('nim_privat', 3000);
    const now  = new Date();
    const yy   = now.getFullYear().toString().slice(-2);
    const mm   = String(now.getMonth() + 1).padStart(2, '0');
    return `${yy}.${mm}.${urut}`;
  }
}