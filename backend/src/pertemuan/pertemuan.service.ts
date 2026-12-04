import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, IsNull, Repository } from 'typeorm';
import { Pertemuan, StatusKehadiranPrivat } from './pertemuan.entity';
import { AbsensiPPKT, StatusKehadiran } from '../absensi/absensi-ppkt.entity';
import {
  Pendaftaran,
  JenisProgram,
  StatusPendaftaran,
} from '../pendaftaran/pendaftaran.entity';
import {
  BuatPertemuanPPKTDto,
  BuatPertemuanPrivatDto,
} from './dto/buat-pertemuan.dto';
import { AbsensiItemDto } from '../absensi/dto/update-absensi.dto';
import { PembayaranService } from '../pembayaran/pembayaran.service';
import { JadwalService } from '../jadwal/jadwal.service';

@Injectable()
export class PertemuanService {
  constructor(
    @InjectRepository(Pertemuan) private pertemuanRepo: Repository<Pertemuan>,
    @InjectRepository(AbsensiPPKT) private absensiRepo: Repository<AbsensiPPKT>,
    @InjectRepository(Pendaftaran)
    private pendaftaranRepo: Repository<Pendaftaran>,
    @Inject(forwardRef(() => PembayaranService))
    private pembayaranService: PembayaranService,
    private jadwalService: JadwalService,
  ) {}

  async buatPertemuanPPKT(dto: BuatPertemuanPPKTDto): Promise<{
    pertemuan: Pertemuan;
    jumlah_peserta: number;
  }> {
    const jumlahSebelumnya = await this.pertemuanRepo.count({
      where: {
        kelas: { id_kelas: dto.kelas_id },
        pendaftaran: IsNull(),
      },
    });

    const tanggalPertemuan = dto.tanggal ? new Date(dto.tanggal) : new Date();

    const pertemuan: DeepPartial<Pertemuan> = {
      kelas: { id_kelas: dto.kelas_id },
      instruktur: { id_instruktur: dto.instruktur_id },
      pendaftaran: undefined,
      pertemuan_ke: jumlahSebelumnya + 1,
      tanggal: tanggalPertemuan,
      catatan: dto.catatan ?? '',
    };

    const saved = await this.pertemuanRepo.save(pertemuan);

    const pesertaPPKT = await this.pendaftaranRepo.find({
      where: { program: JenisProgram.PPKT, status: StatusPendaftaran.AKTIF },
    });

    if (pesertaPPKT.length > 0) {
      const absensiList = pesertaPPKT.map((p) =>
        this.absensiRepo.create({
          pertemuan: saved as any,
          pendaftaran: p,
          status: StatusKehadiran.TIDAK_HADIR,
        }),
      );
      await this.absensiRepo.save(absensiList);
    }

    const result = await this.pertemuanRepo.findOne({
      where: { id_pertemuan: saved.id_pertemuan },
    });
    return { pertemuan: result!, jumlah_peserta: pesertaPPKT.length };
  }

  async updateAbsensiPPKT(
    pertemuan_id: number,
    updates: AbsensiItemDto[],
  ): Promise<AbsensiPPKT[]> {
    const results: AbsensiPPKT[] = [];
    for (const item of updates) {
      const absensi = await this.absensiRepo.findOne({
        where: {
          pertemuan: { id_pertemuan: pertemuan_id },
          pendaftaran: { id_pendaftaran: item.pendaftaran_id },
        },
      });
      if (!absensi) continue;
      absensi.status = item.status;
      results.push(await this.absensiRepo.save(absensi));
    }
    return results;
  }

  async getAbsensiPertemuan(pertemuan_id: number): Promise<AbsensiPPKT[]> {
    return this.absensiRepo.find({
      where: { pertemuan: { id_pertemuan: pertemuan_id } },
      relations: [
        'pendaftaran',
        'pendaftaran.peserta',
        'pendaftaran.peserta.akun',
      ],
    });
  }

  async getPertemuanPPKT(kelas_id: number): Promise<Pertemuan[]> {
    return this.pertemuanRepo.find({
      where: { kelas: { id_kelas: kelas_id }, pendaftaran: IsNull() },
      order: { pertemuan_ke: 'ASC' },
      relations: ['instruktur', 'instruktur.akun'],
    });
  }

  async buatPertemuanPrivat(dto: BuatPertemuanPrivatDto): Promise<{
    pertemuan: Pertemuan;
    sisa_pertemuan: number;
  }> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: dto.pendaftaran_id },
    });
    if (!pendaftaran)
      throw new NotFoundException('Pendaftaran tidak ditemukan');
    if (pendaftaran.program !== JenisProgram.PRIVAT)
      throw new BadRequestException('Bukan pendaftaran Privat');
    if (pendaftaran.status !== StatusPendaftaran.AKTIF)
      throw new BadRequestException('Pendaftaran tidak aktif');

    // Instruktur pertemuan privat harus sesuai dengan salah satu jadwal yang
    // sudah dipilih peserta (kalau peserta sudah memilih jadwal instruktur).
    const bookingList = await this.jadwalService.getBookingAktifList(dto.pendaftaran_id);
    if (
      bookingList.length > 0 &&
      !bookingList.some((b) => b.jadwal.instruktur.id_instruktur === dto.instruktur_id)
    ) {
      throw new BadRequestException(
        'Instruktur tidak sesuai dengan jadwal yang dipilih peserta',
      );
    }

    const sudah = await this.pertemuanRepo.count({
      where: {
        pendaftaran: { id_pendaftaran: dto.pendaftaran_id },
        status_kehadiran: StatusKehadiranPrivat.HADIR,
      },
    });
    if (sudah >= 24)
      throw new BadRequestException(
        'Pertemuan Privat sudah mencapai maksimum 24x',
      );

    if (sudah >= 1) {
      const lunas = await this.pembayaranService.cekSudahLunasKursusPrivat(
        dto.pendaftaran_id,
      );
      if (!lunas) {
        throw new BadRequestException(
          'Peserta belum melunasi biaya kursus privat. Selesaikan pembayaran terlebih dahulu sebelum melanjutkan pertemuan berikutnya',
        );
      }
    }

    const tanggalPrivat = dto.tanggal ? new Date(dto.tanggal) : new Date();
    const statusKehadiran = dto.status_kehadiran ?? StatusKehadiranPrivat.HADIR;

    // pertemuan_ke tetap urut kronologis dari semua baris (termasuk yang
    // izin/sakit/batal), supaya riwayat pertemuan gak bolong nomornya.
    const nomorUrutSemua = await this.pertemuanRepo.count({
      where: { pendaftaran: { id_pendaftaran: dto.pendaftaran_id } },
    });

    const pertemuan = this.pertemuanRepo.create({
      kelas: { id_kelas: dto.kelas_id } as any,
      instruktur: { id_instruktur: dto.instruktur_id } as any,
      pendaftaran: { id_pendaftaran: dto.pendaftaran_id } as any,
      pertemuan_ke: nomorUrutSemua + 1,
      tanggal: tanggalPrivat,
      status_kehadiran: statusKehadiran,
      catatan: dto.catatan || undefined,
    });
    const saved = (await this.pertemuanRepo.save(pertemuan)) as Pertemuan;
    const result = await this.pertemuanRepo.findOne({
      where: { id_pertemuan: saved.id_pertemuan },
    });

    const sudahHadirSetelahIni =
      statusKehadiran === StatusKehadiranPrivat.HADIR ? sudah + 1 : sudah;

    if (sudahHadirSetelahIni === 1 && statusKehadiran === StatusKehadiranPrivat.HADIR) {
      await this.pembayaranService.buatTagihanKursusPrivat(dto.pendaftaran_id);
    }

    return { pertemuan: result!, sisa_pertemuan: 24 - sudahHadirSetelahIni };
  }

  async getPertemuanPrivat(pendaftaran_id: number): Promise<Pertemuan[]> {
    return this.pertemuanRepo.find({
      where: { pendaftaran: { id_pendaftaran: pendaftaran_id } },
      order: { pertemuan_ke: 'ASC' },
      relations: ['kelas'],
    });
  }

  async getSisaPertemuanPrivat(pendaftaran_id: number): Promise<number> {
    const sudah = await this.pertemuanRepo.count({
      where: {
        pendaftaran: { id_pendaftaran: pendaftaran_id },
        status_kehadiran: StatusKehadiranPrivat.HADIR,
      },
    });
    return 24 - sudah;
  }
}