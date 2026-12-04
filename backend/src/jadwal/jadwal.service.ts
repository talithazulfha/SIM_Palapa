import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JadwalInstruktur, HariEnum } from './jadwal-instruktur.entity';
import { BookingPrivat, StatusBooking } from './booking-privat.entity';
import { JadwalPPKT } from './jadwal-ppkt.entity';
import {
  Pendaftaran,
  JenisProgram,
  StatusPendaftaran,
} from '../pendaftaran/pendaftaran.entity';
import { Instruktur } from '../instruktur/instruktur.entity';
import { InstrukturPendaftaran } from '../instruktur/instruktur-pendaftaran.entity';
import { PembayaranService } from '../pembayaran/pembayaran.service';
import {
  BuatJadwalInstrukturDto,
  UpdateJadwalInstrukturDto,
  PilihJadwalPrivatDto,
  BuatJadwalPPKTDto,
  UpdateJadwalPPKTDto,
} from './dto/jadwal.dto';

function overlap(
  aMulai: string,
  aSelesai: string,
  bMulai: string,
  bSelesai: string,
): boolean {
  return aMulai < bSelesai && bMulai < aSelesai;
}

@Injectable()
export class JadwalService {
  constructor(
    @InjectRepository(JadwalInstruktur)
    private jadwalRepo: Repository<JadwalInstruktur>,
    @InjectRepository(BookingPrivat)
    private bookingRepo: Repository<BookingPrivat>,
    @InjectRepository(JadwalPPKT)
    private jadwalPpktRepo: Repository<JadwalPPKT>,
    @InjectRepository(Pendaftaran)
    private pendaftaranRepo: Repository<Pendaftaran>,
    @InjectRepository(Instruktur)
    private instrukturRepo: Repository<Instruktur>,
    @InjectRepository(InstrukturPendaftaran)
    private instrukturPendaftaranRepo: Repository<InstrukturPendaftaran>,
    @Inject(forwardRef(() => PembayaranService))
    private pembayaranService: PembayaranService,
  ) {}

  private validasiJam(
    jam_mulai: string,
    jam_selesai: string,
    wajibDurasiMenit?: number,
  ) {
    if (jam_mulai >= jam_selesai) {
      throw new BadRequestException(
        'Jam mulai harus lebih awal dari jam selesai',
      );
    }
    if (wajibDurasiMenit) {
      const [h1, m1] = jam_mulai.split(':').map(Number);
      const [h2, m2] = jam_selesai.split(':').map(Number);
      const durasi = h2 * 60 + m2 - (h1 * 60 + m1);
      if (durasi !== wajibDurasiMenit) {
        const jam = wajibDurasiMenit / 60;
        throw new BadRequestException(
          `Durasi 1 sesi privat harus tepat ${jam} jam (${wajibDurasiMenit} menit). Jam yang kamu masukkan berdurasi ${(durasi / 60).toFixed(1)} jam.`,
        );
      }
    }
  }

  private async cekBentrokInstruktur(
    instruktur_id: number,
    hari: HariEnum,
    jam_mulai: string,
    jam_selesai: string,
    opts?: { excludeJadwalInstrukturId?: number; excludeJadwalPpktId?: number },
  ) {
    const jadwalPrivat = await this.jadwalRepo.find({
      where: {
        instruktur: { id_instruktur: instruktur_id },
        hari,
        aktif: true,
      },
    });
    for (const j of jadwalPrivat) {
      if (j.id_jadwal === opts?.excludeJadwalInstrukturId) continue;
      if (overlap(jam_mulai, jam_selesai, j.jam_mulai, j.jam_selesai)) {
        throw new BadRequestException(
          `Instruktur sudah memiliki jadwal privat pada ${hari} ${j.jam_mulai}-${j.jam_selesai}`,
        );
      }
    }

    const jadwalPpkt = await this.jadwalPpktRepo.find({
      where: {
        instruktur: { id_instruktur: instruktur_id },
        hari,
        aktif: true,
      },
    });
    for (const j of jadwalPpkt) {
      if (j.id_jadwal_ppkt === opts?.excludeJadwalPpktId) continue;
      if (overlap(jam_mulai, jam_selesai, j.jam_mulai, j.jam_selesai)) {
        throw new BadRequestException(
          `Instruktur sudah memiliki jadwal PPKT pada ${hari} ${j.jam_mulai}-${j.jam_selesai}`,
        );
      }
    }
  }

  async instrukturTambahJadwal(
    instruktur_id: number,
    dto: BuatJadwalInstrukturDto,
  ): Promise<JadwalInstruktur> {
    this.validasiJam(dto.jam_mulai, dto.jam_selesai, 90);
    await this.cekBentrokInstruktur(
      instruktur_id,
      dto.hari,
      dto.jam_mulai,
      dto.jam_selesai,
    );

    const jadwal = this.jadwalRepo.create({
      instruktur: { id_instruktur: instruktur_id } as any,
      hari: dto.hari,
      jam_mulai: dto.jam_mulai,
      jam_selesai: dto.jam_selesai,
      kuota: dto.kuota ?? 6,
    });
    return this.jadwalRepo.save(jadwal);
  }

  async instrukturUpdateJadwal(
    instruktur_id: number,
    id_jadwal: number,
    dto: UpdateJadwalInstrukturDto,
  ): Promise<JadwalInstruktur> {
    const jadwal = await this.jadwalRepo.findOne({
      where: { id_jadwal, instruktur: { id_instruktur: instruktur_id } },
    });
    if (!jadwal) throw new NotFoundException('Jadwal tidak ditemukan');

    const hari = dto.hari ?? jadwal.hari;
    const jam_mulai = dto.jam_mulai ?? jadwal.jam_mulai;
    const jam_selesai = dto.jam_selesai ?? jadwal.jam_selesai;
    this.validasiJam(jam_mulai, jam_selesai, 90);

    if (dto.aktif !== false) {
      await this.cekBentrokInstruktur(
        instruktur_id,
        hari,
        jam_mulai,
        jam_selesai,
        {
          excludeJadwalInstrukturId: id_jadwal,
        },
      );
    }

    jadwal.hari = hari;
    jadwal.jam_mulai = jam_mulai;
    jadwal.jam_selesai = jam_selesai;
    if (dto.aktif !== undefined) jadwal.aktif = dto.aktif;
    return this.jadwalRepo.save(jadwal);
  }

  async listJadwalInstruktur(
    instruktur_id: number,
  ): Promise<(JadwalInstruktur & { peserta_terdaftar: any[] })[]> {
    const jadwalList = await this.jadwalRepo.find({
      where: { instruktur: { id_instruktur: instruktur_id } },
      order: { hari: 'ASC', jam_mulai: 'ASC' },
    });

    const hasil: (JadwalInstruktur & { peserta_terdaftar: any[] })[] = [];
    for (const j of jadwalList) {
      const bookingAktif = await this.bookingRepo.find({
        where: {
          jadwal: { id_jadwal: j.id_jadwal },
          status: StatusBooking.AKTIF,
        },
        relations: [
          'pendaftaran',
          'pendaftaran.peserta',
          'pendaftaran.peserta.akun',
        ],
      });
      const peserta_terdaftar = bookingAktif.map((b) => ({
        id_pendaftaran: b.pendaftaran.id_pendaftaran,
        nama: b.pendaftaran.peserta?.akun?.nama ?? '—',
        nomor_identitas: b.pendaftaran.nomor_identitas,
      }));
      hasil.push({ ...j, peserta_terdaftar });
    }
    return hasil;
  }

  async listJadwalTersedia(): Promise<
    (JadwalInstruktur & { sisa_kuota: number })[]
  > {
    const semua = await this.jadwalRepo.find({
      where: { aktif: true },
      order: { hari: 'ASC', jam_mulai: 'ASC' },
    });
    const hasil: (JadwalInstruktur & { sisa_kuota: number })[] = [];
    for (const j of semua) {
      const terpakai = await this.bookingRepo.count({
        where: {
          jadwal: { id_jadwal: j.id_jadwal },
          status: StatusBooking.AKTIF,
        },
      });
      hasil.push({ ...j, sisa_kuota: Math.max(0, j.kuota - terpakai) });
    }
    return hasil;
  }

  async adminTambahKuota(
    id_jadwal: number,
    tambahan: number,
  ): Promise<JadwalInstruktur> {
    const jadwal = await this.jadwalRepo.findOne({ where: { id_jadwal } });
    if (!jadwal) throw new NotFoundException('Jadwal tidak ditemukan');
    jadwal.kuota += tambahan;
    return this.jadwalRepo.save(jadwal);
  }

  async pesertaPilihJadwal(dto: PilihJadwalPrivatDto): Promise<BookingPrivat> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: dto.pendaftaran_id },
    });
    if (!pendaftaran)
      throw new NotFoundException('Pendaftaran tidak ditemukan');
    if (pendaftaran.program !== JenisProgram.PRIVAT) {
      throw new BadRequestException(
        'Pemilihan jadwal ini khusus program Privat',
      );
    }
    if (pendaftaran.status !== StatusPendaftaran.AKTIF) {
      throw new BadRequestException(
        'Pendaftaran belum aktif. Selesaikan pembayaran pendaftaran terlebih dahulu',
      );
    }

    const sudahLunasKursus =
      await this.pembayaranService.cekSudahLunasKursusPrivat(
        dto.pendaftaran_id,
      );
    if (!sudahLunasKursus) {
      throw new BadRequestException(
        'Selesaikan pembayaran biaya kursus privat terlebih dahulu sebelum memilih jadwal instruktur',
      );
    }

    const jadwal = await this.jadwalRepo.findOne({
      where: { id_jadwal: dto.jadwal_id, aktif: true },
      relations: ['instruktur'],
    });
    if (!jadwal)
      throw new NotFoundException('Jadwal instruktur tidak ditemukan');

    const terpakai = await this.bookingRepo.count({
      where: {
        jadwal: { id_jadwal: dto.jadwal_id },
        status: StatusBooking.AKTIF,
      },
    });
    if (terpakai >= jadwal.kuota) {
      throw new BadRequestException(
        'Jadwal ini sudah penuh. Silakan hubungi admin melalui WA untuk penambahan kuota, atau pilih jadwal lain',
      );
    }

    const bookingSama = await this.bookingRepo.findOne({
      where: {
        pendaftaran: { id_pendaftaran: dto.pendaftaran_id },
        jadwal: { id_jadwal: dto.jadwal_id },
        status: StatusBooking.AKTIF,
      },
    });
    if (bookingSama) {
      throw new BadRequestException('Jadwal ini sudah kamu pilih sebelumnya');
    }

    // Catatan: peserta Privat sekarang boleh memilih lebih dari satu jadwal
    // instruktur sekaligus, jadi booking aktif sebelumnya TIDAK dinonaktifkan.
    const booking = this.bookingRepo.create({
      jadwal: { id_jadwal: dto.jadwal_id } as any,
      pendaftaran: { id_pendaftaran: dto.pendaftaran_id } as any,
      status: StatusBooking.AKTIF,
    });
    const saved = await this.bookingRepo.save(booking);

    await this.syncInstrukturPendaftaran(
      dto.pendaftaran_id,
      jadwal.instruktur.id_instruktur,
    );

    return saved;
  }

  private async syncInstrukturPendaftaran(
    pendaftaran_id: number,
    instruktur_id: number,
  ) {
    // Catatan: peserta Privat sekarang boleh punya lebih dari satu instruktur
    // aktif sekaligus (sesuai jumlah jadwal yang dipilih), jadi tautan aktif
    // instruktur lain TIDAK dinonaktifkan di sini.
    const sudahAda = await this.instrukturPendaftaranRepo.findOne({
      where: {
        pendaftaran: { id_pendaftaran: pendaftaran_id },
        instruktur: { id_instruktur: instruktur_id },
        is_aktif: true,
      },
    });
    if (sudahAda) return;

    const today = new Date().toISOString().slice(0, 10);
    const baru = this.instrukturPendaftaranRepo.create({
      instruktur: { id_instruktur: instruktur_id } as any,
      pendaftaran: { id_pendaftaran: pendaftaran_id } as any,
      tanggal_mulai: today,
      is_aktif: true,
    });
    await this.instrukturPendaftaranRepo.save(baru);
  }

  async getBookingAktif(pendaftaran_id: number): Promise<BookingPrivat | null> {
    return this.bookingRepo.findOne({
      where: {
        pendaftaran: { id_pendaftaran: pendaftaran_id },
        status: StatusBooking.AKTIF,
      },
    });
  }

  async getBookingAktifList(pendaftaran_id: number): Promise<BookingPrivat[]> {
    return this.bookingRepo.find({
      where: {
        pendaftaran: { id_pendaftaran: pendaftaran_id },
        status: StatusBooking.AKTIF,
      },
      order: { created_at: 'ASC' },
    });
  }

  async batalkanBooking(
    pendaftaran_id: number,
    jadwal_id?: number,
  ): Promise<{ message: string }> {
    const bookingList = jadwal_id
      ? await this.bookingRepo.find({
          where: {
            pendaftaran: { id_pendaftaran: pendaftaran_id },
            jadwal: { id_jadwal: jadwal_id },
            status: StatusBooking.AKTIF,
          },
          relations: ['jadwal', 'jadwal.instruktur'],
        })
      : await this.bookingRepo.find({
          where: {
            pendaftaran: { id_pendaftaran: pendaftaran_id },
            status: StatusBooking.AKTIF,
          },
          relations: ['jadwal', 'jadwal.instruktur'],
        });

    if (bookingList.length === 0)
      throw new NotFoundException('Tidak ada jadwal aktif untuk dibatalkan');

    for (const b of bookingList) b.status = StatusBooking.BERHENTI;
    await this.bookingRepo.save(bookingList);

    for (const b of bookingList) {
      const instruktur_id = b.jadwal.instruktur.id_instruktur;
      const masihAdaBookingLain = await this.bookingRepo.findOne({
        where: {
          pendaftaran: { id_pendaftaran: pendaftaran_id },
          status: StatusBooking.AKTIF,
          jadwal: { instruktur: { id_instruktur: instruktur_id } },
        },
      });
      if (masihAdaBookingLain) continue;

      const aktif = await this.instrukturPendaftaranRepo.findOne({
        where: {
          pendaftaran: { id_pendaftaran: pendaftaran_id },
          instruktur: { id_instruktur: instruktur_id },
          is_aktif: true,
        },
      });
      if (aktif) {
        aktif.is_aktif = false;
        aktif.tanggal_berhenti = new Date().toISOString().slice(0, 10);
        await this.instrukturPendaftaranRepo.save(aktif);
      }
    }

    return { message: 'Jadwal berhasil dibatalkan' };
  }

  async adminBuatJadwalPPKT(dto: BuatJadwalPPKTDto): Promise<JadwalPPKT> {
    this.validasiJam(dto.jam_mulai, dto.jam_selesai);
    const instruktur = await this.instrukturRepo.findOne({
      where: { id_instruktur: dto.instruktur_id },
    });
    if (!instruktur) throw new NotFoundException('Instruktur tidak ditemukan');

    await this.cekBentrokInstruktur(
      dto.instruktur_id,
      dto.hari,
      dto.jam_mulai,
      dto.jam_selesai,
    );

    const jadwal = this.jadwalPpktRepo.create({
      kelas: { id_kelas: dto.id_kelas } as any,
      instruktur: { id_instruktur: dto.instruktur_id } as any,
      hari: dto.hari,
      jam_mulai: dto.jam_mulai,
      jam_selesai: dto.jam_selesai,
    });
    return this.jadwalPpktRepo.save(jadwal);
  }

  async adminUpdateJadwalPPKT(
    id_jadwal_ppkt: number,
    dto: UpdateJadwalPPKTDto,
  ): Promise<JadwalPPKT> {
    const jadwal = await this.jadwalPpktRepo.findOne({
      where: { id_jadwal_ppkt },
    });
    if (!jadwal) throw new NotFoundException('Jadwal PPKT tidak ditemukan');

    const instruktur_id = dto.instruktur_id ?? jadwal.instruktur.id_instruktur;
    const hari = dto.hari ?? jadwal.hari;
    const jam_mulai = dto.jam_mulai ?? jadwal.jam_mulai;
    const jam_selesai = dto.jam_selesai ?? jadwal.jam_selesai;
    this.validasiJam(jam_mulai, jam_selesai);

    if (dto.aktif !== false) {
      await this.cekBentrokInstruktur(
        instruktur_id,
        hari,
        jam_mulai,
        jam_selesai,
        {
          excludeJadwalPpktId: id_jadwal_ppkt,
        },
      );
    }

    if (dto.instruktur_id)
      jadwal.instruktur = { id_instruktur: dto.instruktur_id } as any;
    jadwal.hari = hari;
    jadwal.jam_mulai = jam_mulai;
    jadwal.jam_selesai = jam_selesai;
    if (dto.aktif !== undefined) jadwal.aktif = dto.aktif;
    return this.jadwalPpktRepo.save(jadwal);
  }

  async listJadwalPPKT(kelas_id?: number): Promise<JadwalPPKT[]> {
    return this.jadwalPpktRepo.find({
      where: kelas_id ? { kelas: { id_kelas: kelas_id } } : {},
      order: { hari: 'ASC', jam_mulai: 'ASC' },
    });
  }
}
