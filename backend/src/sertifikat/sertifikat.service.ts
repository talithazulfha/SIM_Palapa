import {
  Injectable, NotFoundException, BadRequestException, Inject, forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Pendaftaran, JenisProgram, StatusPendaftaran } from '../pendaftaran/pendaftaran.entity';
import { NilaiPeserta, StatusNilai } from '../nilai/nilai-peserta.entity';
import { Pertemuan, StatusKehadiranPrivat } from '../pertemuan/pertemuan.entity';
import { AbsensiPPKT, StatusKehadiran } from '../absensi/absensi-ppkt.entity';
import { Akun, Role } from '../akun/akun.entity';
import { SertifikatCounter } from './sertifikat-counter.entity';
import { PembayaranService } from '../pembayaran/pembayaran.service';

const MIN_PERSENTASE_HADIR_PPKT = 80;

@Injectable()
export class SertifikatService {
  constructor(
    @InjectRepository(Pendaftaran)    private pendaftaranRepo: Repository<Pendaftaran>,
    @InjectRepository(NilaiPeserta) private nilaiRepo: Repository<NilaiPeserta>,
    @InjectRepository(Pertemuan)      private pertemuanRepo: Repository<Pertemuan>,
    @InjectRepository(AbsensiPPKT)    private absensiRepo: Repository<AbsensiPPKT>,
    @InjectRepository(Akun)           private akunRepo: Repository<Akun>,
    private dataSource: DataSource,
    @Inject(forwardRef(() => PembayaranService))
    private pembayaranService: PembayaranService,
  ) {}

  // --- Generator nomor sertifikat, murni milik module sertifikat, tabelnya
  // sendiri (sertifikat_counter) -- tidak numpang tabel nomor bersama.
  private static readonly ROMAN = [
    'I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII',
  ];

  private async generateNomorSertifikat(tipe: 'sertifikat_ppkt' | 'sertifikat_privat', kode: string): Promise<string> {
    const urut = await this.dataSource.transaction(async (em) => {
      let row = await em.findOne(SertifikatCounter, {
        where: { tipe },
        lock: { mode: 'pessimistic_write' },
      });
      if (!row) {
        row = em.create(SertifikatCounter, { tipe, nomor_terakhir: 999 });
      }
      row.nomor_terakhir += 1;
      await em.save(SertifikatCounter, row);
      return row.nomor_terakhir;
    });
    const now = new Date();
    const bulanRomawi = SertifikatService.ROMAN[now.getMonth()];
    return `${urut}/${kode}/LKP-PC/${bulanRomawi}/${now.getFullYear()}`;
  }

  async cekSyarat(pendaftaran_id: number): Promise<{ siap: boolean; alasan: string[] }> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where    : { id_pendaftaran: pendaftaran_id },
      relations: ['peserta'],
    });
    if (!pendaftaran) throw new NotFoundException('Pendaftaran tidak ditemukan');

    const alasan: string[] = [];

    const belumApprove = await this.nilaiRepo.count({
      where: [
        { pendaftaran: { id_pendaftaran: pendaftaran_id }, status: StatusNilai.DRAFT },
        { pendaftaran: { id_pendaftaran: pendaftaran_id }, status: StatusNilai.SUBMITTED },
      ],
    });
    if (belumApprove > 0) alasan.push('Masih ada nilai yang belum di-approve admin');

    const { lunas, alasan: alasanBelumLunas } = await this.pembayaranService.cekSemuaLunas(pendaftaran_id);
    if (!lunas) alasan.push(...alasanBelumLunas);

    const mhs = pendaftaran.peserta;
    if (!mhs.ktp_url)      alasan.push('KTP belum diupload');
    if (!mhs.kk_url)       alasan.push('KK belum diupload');
    if (!mhs.pas_foto_url) alasan.push('Pas foto belum diupload');

    if (pendaftaran.program === JenisProgram.PRIVAT) {
      const jumlah = await this.pertemuanRepo.count({
        where: {
          pendaftaran: { id_pendaftaran: pendaftaran_id },
          status_kehadiran: StatusKehadiranPrivat.HADIR,
        },
      });
      if (jumlah < 24) alasan.push(`Baru ${jumlah}/24 pertemuan dilaksanakan`);
    }

    if (pendaftaran.program === JenisProgram.PPKT) {
      const semuaAbsensi = await this.absensiRepo.find({
        where: { pendaftaran: { id_pendaftaran: pendaftaran_id } },
      });
      if (semuaAbsensi.length > 0) {
        const hadir = semuaAbsensi.filter((a) => a.status === StatusKehadiran.HADIR).length;
        const persentase = Math.round((hadir / semuaAbsensi.length) * 100);
        if (persentase < MIN_PERSENTASE_HADIR_PPKT) {
          alasan.push(
            `Kehadiran baru ${persentase}% (${hadir}/${semuaAbsensi.length}), minimal ${MIN_PERSENTASE_HADIR_PPKT}% untuk bisa lulus`,
          );
        }
      }
    }

    return { siap: alasan.length === 0, alasan };
  }

  async generateSertifikat(pendaftaran_id: number): Promise<object> {
    const { siap, alasan } = await this.cekSyarat(pendaftaran_id);
    if (!siap) throw new BadRequestException(`Syarat belum terpenuhi: ${alasan.join(' | ')}`);

    const pendaftaran = await this.pendaftaranRepo.findOne({
      where    : { id_pendaftaran: pendaftaran_id },
      relations: ['peserta', 'peserta.akun'],
    });
    if (!pendaftaran) throw new NotFoundException('Pendaftaran tidak ditemukan');

    if (pendaftaran.sertifikat_generated && pendaftaran.snapshot_sertifikat) {
      return pendaftaran.snapshot_sertifikat;
    }

    const nomor_sertifikat = pendaftaran.program === JenisProgram.PPKT
      ? await this.generateNomorSertifikat('sertifikat_ppkt', 'PPKT')
      : await this.generateNomorSertifikat('sertifikat_privat', 'AP');

    const tanggal_terbit = new Date().toISOString().split('T')[0];

    if (pendaftaran.program === JenisProgram.PRIVAT) {
      const pertemuanTerakhir = await this.pertemuanRepo.findOne({
        where    : { pendaftaran: { id_pendaftaran: pendaftaran_id } },
        relations: ['instruktur', 'instruktur.akun'],
        order    : { pertemuan_ke: 'DESC' },
      });
      if (pertemuanTerakhir?.instruktur) {
        pendaftaran.nama_instruktur_snapshot = pertemuanTerakhir.instruktur.akun.nama;
        pendaftaran.ttd_instruktur_snapshot  = pertemuanTerakhir.instruktur.ttd_url;
      }
    }

    pendaftaran.nomor_sertifikat          = nomor_sertifikat;
    pendaftaran.tanggal_terbit_sertifikat = tanggal_terbit;
    pendaftaran.tanggal_selesai           = tanggal_terbit;
    pendaftaran.sertifikat_generated      = true;
    pendaftaran.status                    = StatusPendaftaran.SELESAI; 

    const snapshot = await this.buildDataSertifikat(pendaftaran);
    pendaftaran.snapshot_sertifikat = snapshot;

    await this.pendaftaranRepo.save(pendaftaran);

    return snapshot;
  }

  async generateBatchPPKT(): Promise<{
    berhasil: number;
    gagal: { pendaftaran_id: number; nama: string; alasan: string[] }[];
  }> {
    const semuaPPKT = await this.pendaftaranRepo.find({
      where    : { program: JenisProgram.PPKT, sertifikat_generated: false, status: StatusPendaftaran.AKTIF },
      relations: ['peserta', 'peserta.akun'],
    });

    let berhasil = 0;
    const gagal: { pendaftaran_id: number; nama: string; alasan: string[] }[] = [];

    for (const p of semuaPPKT) {
      const { siap, alasan } = await this.cekSyarat(p.id_pendaftaran);
      if (!siap) {
        gagal.push({ pendaftaran_id: p.id_pendaftaran, nama: p.peserta.akun.nama, alasan });
        continue;
      }
      await this.generateSertifikat(p.id_pendaftaran);
      berhasil++;
    }

    return { berhasil, gagal };
  }

  async verify(nomor: string): Promise<object> {
    if (!nomor) throw new BadRequestException('Nomor sertifikat wajib diisi');
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where    : { nomor_sertifikat: nomor },
      relations: ['peserta', 'peserta.akun'],
    });
    if (!pendaftaran) throw new NotFoundException('Sertifikat tidak ditemukan / tidak valid');
    return {
      valid           : true,
      nomor_sertifikat: pendaftaran.nomor_sertifikat,
      nama            : pendaftaran.peserta.akun.nama,
      program         : pendaftaran.program,
      tanggal_terbit  : pendaftaran.tanggal_terbit_sertifikat,
    };
  }

  async findAllGenerated(nama?: string): Promise<object[]> {
    const qb = this.pendaftaranRepo.createQueryBuilder('p')
      .leftJoinAndSelect('p.peserta', 'mhs')
      .leftJoinAndSelect('mhs.akun', 'akun')
      .where('p.sertifikat_generated = :gen', { gen: true });

    if (nama) {
      qb.andWhere('LOWER(akun.nama) LIKE LOWER(:nama)', { nama: `%${nama}%` });
    }

    qb.orderBy('p.tanggal_terbit_sertifikat', 'DESC');

    const list = await qb.getMany();
    return list.map(p => ({
      id_pendaftaran  : p.id_pendaftaran,
      nama            : p.peserta.akun.nama,
      no_hp           : p.peserta.akun.no_hp,
      nomor_identitas : p.nomor_identitas,
      nomor_sertifikat: p.nomor_sertifikat,
      tanggal_terbit  : p.tanggal_terbit_sertifikat,
      program         : p.program,
      pas_foto_url    : p.peserta.pas_foto_url,
    }));
  }

  async getSertifikat(pendaftaran_id: number): Promise<object> {
    const p = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: pendaftaran_id },
    });
    if (!p) throw new NotFoundException('Pendaftaran tidak ditemukan');
    if (!p.sertifikat_generated) throw new BadRequestException('Sertifikat belum digenerate');

    if (p.snapshot_sertifikat) return p.snapshot_sertifikat;

    const pWithRelations = await this.pendaftaranRepo.findOne({
      where    : { id_pendaftaran: pendaftaran_id },
      relations: ['peserta', 'peserta.akun'],
    });
    return this.buildDataSertifikat(pWithRelations!);
  }

  private async getPimpinanAktif(): Promise<Akun | null> {
    return this.akunRepo.findOne({
      where: { role: Role.PIMPINAN, status_aktif: true },
      order: { created_at: 'DESC' },
    });
  }

  private async buildDataSertifikat(pendaftaran: Pendaftaran): Promise<object> {
    const nilaiList = await this.nilaiRepo.find({
      where    : { pendaftaran: { id_pendaftaran: pendaftaran.id_pendaftaran }, status: StatusNilai.APPROVED },
      relations: ['komponen', 'komponen.kelas'],
    });

    const byKelas = new Map<number, { nama_kelas: string; nilai_final: number }>();
    for (const n of nilaiList) {
      const mid = n.komponen.kelas.id_kelas;
      const k   = Number(n.nilai_angka) * Number(n.bobot_snapshot) / 100;
      if (!byKelas.has(mid)) byKelas.set(mid, { nama_kelas: n.komponen.kelas.nama, nilai_final: 0 });
      byKelas.get(mid)!.nilai_final += k;
    }

    const nilai_per_kelas = Array.from(byKelas.values()).map((v) => ({
      ...v,
      nilai_final: Math.round(v.nilai_final * 100) / 100,
    }));

    const pimpinan = await this.getPimpinanAktif();

    return {
      nama             : pendaftaran.peserta.akun.nama,
      nomor_identitas  : pendaftaran.nomor_identitas,
      nomor_sertifikat : pendaftaran.nomor_sertifikat,
      tanggal_terbit   : pendaftaran.tanggal_terbit_sertifikat,
      program          : pendaftaran.program,
      pas_foto_url     : pendaftaran.peserta.pas_foto_url,
      tempat_lahir     : pendaftaran.peserta.tempat_lahir  || null,
      tanggal_lahir    : pendaftaran.peserta.tanggal_lahir || null,
      nilai_per_kelas,
      instruktur_nama  : pendaftaran.nama_instruktur_snapshot || null,
      instruktur_ttd   : pendaftaran.ttd_instruktur_snapshot  || null,
      pimpinan_nama    : pimpinan?.nama    || null,
      pimpinan_ttd     : pimpinan?.ttd_url || null,
    };
  }
}