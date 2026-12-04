import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NilaiPeserta, StatusNilai } from './nilai-peserta.entity';
import { KomponenNilai } from './komponen-nilai.entity';
import { PeriodePenilaianPPKT } from './periode-penilaian-ppkt.entity';
import { Pendaftaran, JenisProgram } from '../pendaftaran/pendaftaran.entity';
import { Kelas } from '../kelas/kelas.entity';
import { InstrukturPendaftaran } from '../instruktur/instruktur-pendaftaran.entity';
import {
  TambahKomponenDto,
  UpdateKomponenDto,
  SimpanNilaiBulkDto,
  BuatPeriodePenilaianDto,
} from './dto/nilai.dto';

@Injectable()
export class NilaiService {
  constructor(
    @InjectRepository(NilaiPeserta) private nilaiRepo: Repository<NilaiPeserta>,
    @InjectRepository(KomponenNilai)
    private komponenRepo: Repository<KomponenNilai>,
    @InjectRepository(Pendaftaran)
    private pendaftaranRepo: Repository<Pendaftaran>,
    @InjectRepository(Kelas) private kelasRepo: Repository<Kelas>,
    @InjectRepository(InstrukturPendaftaran)
    private instrukturPendaftaranRepo: Repository<InstrukturPendaftaran>,
    @InjectRepository(PeriodePenilaianPPKT)
    private periodePenilaianRepo: Repository<PeriodePenilaianPPKT>,
  ) {}

  /**
   * Pastikan instruktur yang sedang login benar-benar berhak mengisi nilai
   * untuk komponen ini:
   *  - Program PPKT    -> instruktur harus aktif mengampu kelas tsb
   *    (tabel instruktur_kelas).
   *  - Program privat  -> instruktur harus aktif membimbing peserta
   *    (pendaftaran) tsb (tabel instruktur_pendaftaran).
   */
  async assertKomponenMilikInstruktur(
    komponen_id: number,
    instruktur_id: number,
    instrukturKelasRepo: any,
    pendaftaran_id?: number,
  ): Promise<void> {
    const komponen = await this.komponenRepo.findOne({
      where: { id_komponen: komponen_id },
      relations: ['kelas'],
    });
    if (!komponen) throw new NotFoundException('Komponen tidak ditemukan');

    let berhak = false;

    if (komponen.program === JenisProgram.PPKT) {
      const penugasan = await instrukturKelasRepo.findOne({
        where: {
          instruktur: { id_instruktur: instruktur_id },
          kelas: { id_kelas: komponen.kelas.id_kelas },
          is_aktif: true,
        },
      });
      berhak = !!penugasan;
    } else if (pendaftaran_id) {
      const penugasan = await this.instrukturPendaftaranRepo.findOne({
        where: {
          instruktur: { id_instruktur: instruktur_id },
          pendaftaran: { id_pendaftaran: pendaftaran_id },
          is_aktif: true,
        },
      });
      berhak = !!penugasan;
    }

    if (!berhak) {
      throw new ForbiddenException(
        'Kamu tidak berhak mengubah komponen nilai untuk peserta/kelas yang tidak kamu ampu.',
      );
    }
  }

  async tambahKomponen(dto: TambahKomponenDto): Promise<KomponenNilai> {
    const kelas = await this.kelasRepo.findOne({
      where: { id_kelas: dto.id_kelas },
    });
    if (!kelas) throw new NotFoundException('Kelas tidak ditemukan');

    const komponen = this.komponenRepo.create({
      kelas: { id_kelas: dto.id_kelas } as Kelas,
      program: dto.program,
      nama_komponen: dto.nama_komponen,
      bobot: dto.bobot,
    });
    return this.komponenRepo.save(komponen);
  }

  async updateKomponen(
    id: number,
    dto: UpdateKomponenDto,
  ): Promise<KomponenNilai> {
    const komponen = await this.komponenRepo.findOne({
      where: { id_komponen: id },
    });
    if (!komponen) throw new NotFoundException('Komponen tidak ditemukan');
    if (dto.nama_komponen !== undefined)
      komponen.nama_komponen = dto.nama_komponen;
    if (dto.bobot !== undefined) komponen.bobot = dto.bobot;
    return this.komponenRepo.save(komponen);
  }

  async hapusKomponen(id: number): Promise<{ message: string }> {
    const komponen = await this.komponenRepo.findOne({
      where: { id_komponen: id },
    });
    if (!komponen) throw new NotFoundException('Komponen tidak ditemukan');
    komponen.aktif = false;
    await this.komponenRepo.save(komponen);
    return { message: 'Komponen berhasil dihapus' };
  }

  async getKomponenByKelas(
    kelas_id: number,
    program: JenisProgram,
  ): Promise<KomponenNilai[]> {
    return this.komponenRepo.find({
      where: { kelas: { id_kelas: kelas_id }, program, aktif: true },
    });
  }

  async isPenilaianPPKTAktif(): Promise<boolean> {
    const ada = await this.periodePenilaianRepo.findOne({ where: { aktif: true } });
    return !!ada;
  }

  async simpanNilaiBulk(
    dto: SimpanNilaiBulkDto,
    instruktur_id?: number,
  ): Promise<{ message: string; jumlah: number }> {
    if (!dto.items || dto.items.length === 0)
      throw new BadRequestException('Tidak ada nilai untuk disimpan');

    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: dto.pendaftaran_id },
    });
    if (!pendaftaran)
      throw new NotFoundException('Pendaftaran tidak ditemukan');

let periodeAktif: PeriodePenilaianPPKT | null = null;
if (pendaftaran.program === JenisProgram.PPKT) {
  periodeAktif = await this.periodePenilaianRepo.findOne({ where: { aktif: true } });
  if (!periodeAktif) {
    throw new BadRequestException(
      'Periode penilaian PPKT sedang ditutup oleh admin. Nilai belum bisa diinput/diubah.',
    );
  }
}

    const hasil: NilaiPeserta[] = [];

    for (const item of dto.items) {
      const komponen = await this.komponenRepo.findOne({
        where: { id_komponen: item.komponen_id, aktif: true },
      });
      if (!komponen)
        throw new NotFoundException(
          `Komponen nilai #${item.komponen_id} tidak ditemukan`,
        );

      let nilai = await this.nilaiRepo.findOne({
        where: {
          pendaftaran: { id_pendaftaran: dto.pendaftaran_id },
          komponen: { id_komponen: item.komponen_id },
        },
      });

      if (nilai && nilai.status === StatusNilai.APPROVED) {
        throw new BadRequestException(
          `Nilai komponen "${komponen.nama_komponen}" sudah di-OK-kan admin dan terkunci. Hubungi admin kalau perlu revisi.`,
        );
      }

      if (nilai) {
        nilai.nilai_angka = item.nilai_angka;
        nilai.bobot_snapshot = Number(komponen.bobot);
        nilai.status = StatusNilai.SUBMITTED;
        nilai.catatan_reject = null as any;
        if (periodeAktif) nilai.periode_penilaian = periodeAktif;
      } else {
        nilai = this.nilaiRepo.create({
          pendaftaran: { id_pendaftaran: dto.pendaftaran_id } as any,
          komponen,
          nilai_angka: item.nilai_angka,
          bobot_snapshot: Number(komponen.bobot),
          status: StatusNilai.SUBMITTED,
          instruktur: instruktur_id
            ? ({ id_instruktur: instruktur_id } as any)
            : undefined,
            periode_penilaian: periodeAktif ?? undefined,
        });
      }
      hasil.push(await this.nilaiRepo.save(nilai));
    }

    return {
      message: 'Nilai berhasil disimpan dan menunggu di-OK-kan admin',
      jumlah: hasil.length,
    };
  }

  async getKomponenSampleUntukKelas(
    kelas_id: number,
  ): Promise<KomponenNilai | null> {
    return this.komponenRepo.findOne({
      where: { kelas: { id_kelas: kelas_id }, aktif: true },
    });
  }

  async bukaEditNilai(
    pendaftaran_id: number,
    kelas_id: number,
  ): Promise<{ message: string }> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: pendaftaran_id },
    });
    if (!pendaftaran) throw new NotFoundException('Pendaftaran tidak ditemukan');
    if (pendaftaran.sertifikat_generated) {
      throw new BadRequestException(
        'Sertifikat peserta ini sudah terbit, nilai tidak bisa dibuka lagi untuk diedit.',
      );
    }

    const list = await this.nilaiRepo.find({
      where: {
        pendaftaran: { id_pendaftaran: pendaftaran_id },
        komponen: { kelas: { id_kelas: kelas_id } },
      },
    });
    if (list.length === 0)
      throw new NotFoundException('Belum ada nilai untuk kelas ini');

    for (const n of list) {
      n.status = StatusNilai.DRAFT;
      n.catatan_reject = null as any;
    }
    await this.nilaiRepo.save(list);
    return { message: 'Nilai dibuka kembali oleh admin, instruktur bisa edit lalu simpan ulang' };
  }

  // Admin klik "OK" -> kunci semua komponen nilai peserta utk kelas ini
  // jadi APPROVED sekaligus (bukan per-komponen). Setelah ini instruktur
  // gak bisa ubah lagi, dan sertifikat baru bisa digenerate.
  async finalisasiNilai(
    pendaftaran_id: number,
    kelas_id: number,
  ): Promise<{ message: string; jumlah: number }> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: pendaftaran_id },
    });
    if (!pendaftaran) throw new NotFoundException('Pendaftaran tidak ditemukan');

    const komponenAktif = await this.komponenRepo.find({
      where: { kelas: { id_kelas: kelas_id }, program: pendaftaran.program, aktif: true },
    });
    if (komponenAktif.length === 0)
      throw new BadRequestException('Belum ada komponen nilai untuk kelas ini');

    const list = await this.nilaiRepo.find({
      where: {
        pendaftaran: { id_pendaftaran: pendaftaran_id },
        komponen: { kelas: { id_kelas: kelas_id } },
      },
    });

    const belumDiisi = komponenAktif.filter(
      (k) => !list.some((n) => n.komponen.id_komponen === k.id_komponen),
    );
    if (belumDiisi.length > 0) {
      throw new BadRequestException(
        `Masih ada komponen yang belum diisi instruktur: ${belumDiisi.map((k) => k.nama_komponen).join(', ')}`,
      );
    }

    const sudahApproved = list.filter((n) => n.status === StatusNilai.APPROVED);
    if (sudahApproved.length === list.length) {
      return { message: 'Nilai peserta ini sudah di-OK-kan sebelumnya', jumlah: 0 };
    }

    for (const n of list) {
      n.status = StatusNilai.APPROVED;
    }
    await this.nilaiRepo.save(list);

    return {
      message: 'Nilai berhasil di-OK-kan admin dan terkunci. Sertifikat sudah bisa digenerate.',
      jumlah: list.length,
    };
  }

  // --- Periode penilaian PPKT (admin toggle manual) ---
  async buatPeriodePenilaian(dto: BuatPeriodePenilaianDto): Promise<PeriodePenilaianPPKT> {
    const periode = this.periodePenilaianRepo.create({
      nama_periode: dto.nama_periode,
      tanggal_buka: dto.tanggal_buka ? new Date(dto.tanggal_buka) : undefined,
      tanggal_tutup: dto.tanggal_tutup ? new Date(dto.tanggal_tutup) : undefined,
      aktif: false,
    });
    return this.periodePenilaianRepo.save(periode);
  }

  async listPeriodePenilaian(): Promise<PeriodePenilaianPPKT[]> {
    return this.periodePenilaianRepo.find({ order: { created_at: 'DESC' } });
  }

  async bukaPeriodePenilaian(id: number): Promise<PeriodePenilaianPPKT> {
    const periode = await this.periodePenilaianRepo.findOne({ where: { id_periode_penilaian: id } });
    if (!periode) throw new NotFoundException('Periode penilaian tidak ditemukan');
    periode.aktif = true;
    return this.periodePenilaianRepo.save(periode);
  }

  async tutupPeriodePenilaian(id: number): Promise<PeriodePenilaianPPKT> {
    const periode = await this.periodePenilaianRepo.findOne({ where: { id_periode_penilaian: id } });
    if (!periode) throw new NotFoundException('Periode penilaian tidak ditemukan');
    periode.aktif = false;
    return this.periodePenilaianRepo.save(periode);
  }

  async getNilaiPeserta(pendaftaran_id: number): Promise<NilaiPeserta[]> {
    return this.nilaiRepo.find({
      where: { pendaftaran: { id_pendaftaran: pendaftaran_id } },
      relations: ['komponen', 'komponen.kelas'],
    });
  }

  async getNilaiFinalPerKelas(pendaftaran_id: number) {
    const nilaiList = await this.nilaiRepo.find({
      where: {
        pendaftaran: { id_pendaftaran: pendaftaran_id },
        status: StatusNilai.APPROVED,
      },
      relations: ['komponen', 'komponen.kelas'],
    });

    const byKelas = new Map<
      number,
      { nama_kelas: string; items: NilaiPeserta[] }
    >();
    for (const n of nilaiList) {
      const mid = n.komponen.kelas.id_kelas;
      if (!byKelas.has(mid)) {
        byKelas.set(mid, { nama_kelas: n.komponen.kelas.nama, items: [] });
      }
      byKelas.get(mid)!.items.push(n);
    }

    const result: Array<{
      kelas: string;
      detail_komponen: {
        nama: string;
        bobot_snapshot: number;
        nilai: number;
        kontribusi: number;
      }[];
      nilai_final: number;
    }> = [];

    for (const [, { nama_kelas, items }] of byKelas) {
      const detail = items.map((n) => ({
        nama: n.komponen.nama_komponen,
        bobot_snapshot: Number(n.bobot_snapshot),
        nilai: Number(n.nilai_angka),
        kontribusi:
          Math.round(
            ((Number(n.nilai_angka) * Number(n.bobot_snapshot)) / 100) * 100,
          ) / 100,
      }));
      const nilai_final = detail.reduce((sum, d) => sum + d.kontribusi, 0);
      result.push({
        kelas: nama_kelas,
        detail_komponen: detail,
        nilai_final: Math.round(nilai_final * 100) / 100,
      });
    }

    return result;
  }
}
