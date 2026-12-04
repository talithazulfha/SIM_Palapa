import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, DeepPartial, EntityManager, QueryFailedError, Repository } from 'typeorm';
import {
  Pembayaran,
  JenisPembayaran,
  StatusPembayaran,
} from './pembayaran.entity';
import {
  Pendaftaran,
  JenisProgram,
  StatusPendaftaran,
} from '../pendaftaran/pendaftaran.entity';
import { PendaftaranService } from '../pendaftaran/pendaftaran.service';
import { KwitansiCounter } from './kwitansi-counter.entity';
import { TarifService } from '../tarif/tarif.service';
import { InputPembayaranDto } from './dto/input-pembayaran.dto';
import { MidtransService } from './midtrans.service';

const JENIS_BISA_MANUAL = [JenisPembayaran.PENDAFTARAN, JenisPembayaran.GEDUNG];
const MAX_RETRY_KWITANSI = 30;

@Injectable()
export class PembayaranService {
  constructor(
    @InjectRepository(Pembayaran)
    private pembayaranRepo: Repository<Pembayaran>,
    @InjectRepository(Pendaftaran)
    private pendaftaranRepo: Repository<Pendaftaran>,
    @Inject(forwardRef(() => PendaftaranService))
    private pendaftaranService: PendaftaranService,
    private tarifService: TarifService,
    private midtransService: MidtransService,
    private dataSource: DataSource,
  ) {}

  // --- Generator nomor kwitansi, murni milik module pembayaran, tabelnya
  // sendiri (kwitansi_counter) -- tidak numpang tabel nomor bersama.
  // Reset otomatis tiap bulan karena 'periode' berubah tiap bulan.
  private async generateNomorKwitansi(): Promise<string> {
    const now    = new Date();
    const mm     = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy   = now.getFullYear();
    const periode = `${yyyy}_${mm}`;

    const urut = await this.dataSource.transaction(async (em) => {
      let row = await em.findOne(KwitansiCounter, {
        where: { periode },
        lock: { mode: 'pessimistic_write' },
      });
      if (!row) {
        row = em.create(KwitansiCounter, { periode, nomor_terakhir: 0 });
      }
      row.nomor_terakhir += 1;
      await em.save(KwitansiCounter, row);
      return row.nomor_terakhir;
    });

    return `${String(urut).padStart(3, '0')}/${mm}/${yyyy}`;
  }

  async buatTagihanAwalOtomatis(
    pendaftaranId: number,
    manager?: EntityManager,
  ): Promise<void> {
    const pendaftaranRepo = manager
      ? manager.getRepository(Pendaftaran)
      : this.pendaftaranRepo;
    const pembayaranRepo = manager
      ? manager.getRepository(Pembayaran)
      : this.pembayaranRepo;

    const pendaftaran = await pendaftaranRepo.findOne({
      where: { id_pendaftaran: pendaftaranId },
    });
    if (!pendaftaran) return;

    const tarifPendaftaran = await this.tarifService.getNominal(
      pendaftaran.program,
      JenisPembayaran.PENDAFTARAN,
    );
    if (tarifPendaftaran !== null && tarifPendaftaran > 0) {
      await pembayaranRepo.save({
        pendaftaran: { id_pendaftaran: pendaftaranId },
        jenis: JenisPembayaran.PENDAFTARAN,
        nominal: tarifPendaftaran,
        status: StatusPembayaran.MENUNGGU,
      });
    }

    if (pendaftaran.program === JenisProgram.PPKT) {
      const tarifGedung = await this.tarifService.getNominal(
        pendaftaran.program,
        JenisPembayaran.GEDUNG,
      );
      if (tarifGedung !== null && tarifGedung > 0) {
        await pembayaranRepo.save({
          pendaftaran: { id_pendaftaran: pendaftaranId },
          jenis: JenisPembayaran.GEDUNG,
          nominal: tarifGedung,
          status: StatusPembayaran.MENUNGGU,
        });
      }
    }
  }

  async createQrisTransactionUntukPeserta(
    id_pembayaran: number,
    akun_id: number,
  ): Promise<{
    qr_string: string;
    order_id: string;
    expired_time: string;
  }> {
    const pembayaran = await this.pembayaranRepo.findOne({
      where: { id_pembayaran },
      relations: [
        'pendaftaran',
        'pendaftaran.peserta',
        'pendaftaran.peserta.akun',
      ],
    });
    if (!pembayaran) throw new NotFoundException('Pembayaran tidak ditemukan');

    const pemilikAkunId = pembayaran.pendaftaran?.peserta?.akun?.id_akun;
    if (pemilikAkunId !== akun_id) {
      throw new BadRequestException('Akses pembayaran tidak sah');
    }

    return this.createQrisTransaction(id_pembayaran);
  }

  async createQrisTransaction(id_pembayaran: number): Promise<{
    qr_string: string;
    order_id: string;
    expired_time: string;
  }> {
    const pembayaran = await this.pembayaranRepo.findOne({
      where: { id_pembayaran },
      relations: ['pendaftaran', 'pendaftaran.peserta'],
    });
    if (!pembayaran) throw new NotFoundException('Pembayaran tidak ditemukan');
    if (pembayaran.status !== StatusPembayaran.MENUNGGU) {
      throw new BadRequestException(
        'Hanya tagihan berstatus menunggu yang bisa dibayar',
      );
    }

    if (pembayaran.midtrans_qr_string && pembayaran.midtrans_expired_time) {
      const now = new Date();
      if (now < pembayaran.midtrans_expired_time) {
        return {
          qr_string: pembayaran.midtrans_qr_string,
          order_id: pembayaran.midtrans_order_id,
          expired_time: pembayaran.midtrans_expired_time.toISOString(),
        };
      }
    }

    const orderId = `PAY-${id_pembayaran}-${Date.now()}`;
    const nama = pembayaran.pendaftaran?.peserta?.akun?.nama ?? 'Peserta';

    const result = await this.midtransService.createQrisTransaction({
      orderId,
      amount: Math.round(Number(pembayaran.nominal)),
      customerName: nama,
      itemName: `Pembayaran ${pembayaran.jenis}`,
    });

    pembayaran.midtrans_order_id = orderId;
    pembayaran.midtrans_qr_string = result.qr_string;
    pembayaran.midtrans_expired_time = new Date(result.expired_time);
    pembayaran.midtrans_transaction_id = result.transaction_id;
    await this.pembayaranRepo.save(pembayaran);

    return {
      qr_string: result.qr_string,
      order_id: orderId,
      expired_time: result.expired_time,
    };
  }

  async handleWebhook(payload: any): Promise<void> {
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
    } = payload;

    const isValid = this.midtransService.verifySignature(
      order_id,
      status_code,
      gross_amount,
      signature_key,
    );
    if (!isValid) throw new BadRequestException('Signature tidak valid');

    const pembayaran = await this.pembayaranRepo.findOne({
      where: { midtrans_order_id: order_id },
      relations: ['pendaftaran'],
    });
    if (!pembayaran) return;

    const sukses =
      transaction_status === 'settlement' ||
      (transaction_status === 'capture' && fraud_status === 'accept');

    if (sukses && pembayaran.status === StatusPembayaran.MENUNGGU) {
      pembayaran.catatan = 'Dibayar & disetujui otomatis via QRIS Midtrans';
      await this.terapkanApprove(pembayaran);
    }
  }

  async inputPembayaran(dto: InputPembayaranDto): Promise<Pembayaran> {
    if (!JENIS_BISA_MANUAL.includes(dto.jenis)) {
      throw new BadRequestException(
        'Input pembayaran manual oleh admin hanya berlaku untuk jenis pendaftaran atau gedung. Pembayaran bulanan dan biaya kursus hanya bisa dilunasi lewat QRIS.',
      );
    }

    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: dto.pendaftaran_id },
    });
    if (!pendaftaran)
      throw new NotFoundException('Pendaftaran tidak ditemukan');

    this.validasiJenis(pendaftaran.program, dto.jenis);

    const duplikat = await this.pembayaranRepo.findOne({
      where: {
        pendaftaran: { id_pendaftaran: dto.pendaftaran_id },
        jenis: dto.jenis,
        status: StatusPembayaran.APPROVED,
      },
    });
    if (duplikat) {
      throw new BadRequestException(
        `Pembayaran ${dto.jenis} untuk pendaftaran ini sudah di-approve`,
      );
    }

    let nominal = dto.nominal;
    if (!nominal || nominal <= 0) {
      const nominalTarif = await this.tarifService.getNominal(
        pendaftaran.program,
        dto.jenis,
      );
      if (nominalTarif === null) {
        throw new BadRequestException(`Tarif belum dikonfigurasi.`);
      }
      nominal = nominalTarif;
    }

    if (dto.bukti_url && dto.jenis !== JenisPembayaran.PENDAFTARAN) {
      throw new BadRequestException(
        'Upload bukti manual hanya berlaku untuk pembayaran pendaftaran (kasus peserta lupa token pembayaran).',
      );
    }

    const pembayaran: DeepPartial<Pembayaran> = {
      pendaftaran: { id_pendaftaran: dto.pendaftaran_id },
      jenis: dto.jenis,
      nominal,
      catatan: dto.catatan ?? undefined,
      bukti_url: dto.jenis === JenisPembayaran.PENDAFTARAN ? dto.bukti_url ?? undefined : undefined,
      status: StatusPembayaran.MENUNGGU,
    };

    return this.pembayaranRepo.save(pembayaran);
  }

  async inputPembayaranPubik(
    token_publik: string,
    jenis: JenisPembayaran,
    bulan_tagihan?: string,
  ): Promise<Pembayaran> {
    if (!JENIS_BISA_MANUAL.includes(jenis)) {
      throw new BadRequestException(
        'Pembuatan tagihan lewat token publik hanya berlaku untuk jenis pendaftaran atau gedung.',
      );
    }

    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { token_publik },
    });
    if (!pendaftaran) throw new NotFoundException('Token tidak valid');

    this.validasiJenis(pendaftaran.program, jenis);

    const nominalTarif = await this.tarifService.getNominal(
      pendaftaran.program,
      jenis,
    );
    if (nominalTarif === null)
      throw new BadRequestException(`Tarif belum dikonfigurasi.`);

    const pembayaran: DeepPartial<Pembayaran> = {
      pendaftaran: { id_pendaftaran: pendaftaran.id_pendaftaran },
      jenis,
      nominal: nominalTarif,
      status: StatusPembayaran.MENUNGGU,
    };

    return this.pembayaranRepo.save(pembayaran);
  }

  private async terapkanApprove(pembayaran: Pembayaran): Promise<{
    pembayaran: Pembayaran;
    nomor_kwitansi: string;
    aktivasi?: {
      nomor_identitas: string;
      username: string;
      password_default: string;
    };
  }> {
    let nomor_kwitansi = '';
    let percobaan = 0;

    while (true) {
      nomor_kwitansi = await this.generateNomorKwitansi();
      pembayaran.status = StatusPembayaran.APPROVED;
      pembayaran.nomor_kwitansi = nomor_kwitansi;
      pembayaran.tanggal_approved = new Date();
      try {
        await this.pembayaranRepo.save(pembayaran);
        break;
      } catch (e) {
        percobaan++;
        if (this.isUniqueViolation(e) && percobaan < MAX_RETRY_KWITANSI) {
          continue;
        }
        throw e;
      }
    }

    let aktivasi: any = undefined;

    if (
      pembayaran.jenis === JenisPembayaran.PENDAFTARAN ||
      pembayaran.jenis === JenisPembayaran.GEDUNG
    ) {
      const id_pend = pembayaran.pendaftaran.id_pendaftaran;
      const riwayatTagihan = await this.pembayaranRepo.find({
        where: { pendaftaran: { id_pendaftaran: id_pend } },
      });

      const pendaftaranLunas = riwayatTagihan.some(
        (r) =>
          r.jenis === JenisPembayaran.PENDAFTARAN &&
          r.status === StatusPembayaran.APPROVED,
      );
      const gedungLunas = riwayatTagihan.some(
        (r) =>
          r.jenis === JenisPembayaran.GEDUNG &&
          r.status === StatusPembayaran.APPROVED,
      );

      let pemicuAktivasi = false;
      if (pembayaran.pendaftaran.program === JenisProgram.PPKT) {
        if (pendaftaranLunas && gedungLunas) pemicuAktivasi = true;
      } else {
        if (pendaftaranLunas) pemicuAktivasi = true;
      }

      if (pemicuAktivasi) {
        aktivasi =
          await this.pendaftaranService.aktivasiSetelahPembayaran(id_pend);
        await this.buatTagihanLanjutanOtomatis(id_pend);
      }
    }

    return { pembayaran, nomor_kwitansi, aktivasi };
  }

  async approvePembayaran(id_pembayaran: number): Promise<{
    pembayaran: Pembayaran;
    nomor_kwitansi: string;
    aktivasi?: {
      nomor_identitas: string;
      username: string;
      password_default: string;
    };
  }> {
    const pembayaran = await this.pembayaranRepo.findOne({
      where: { id_pembayaran },
      relations: ['pendaftaran'],
    });
    if (!pembayaran) throw new NotFoundException('Pembayaran tidak ditemukan');
    if (pembayaran.status !== StatusPembayaran.MENUNGGU) {
      throw new BadRequestException('Pembayaran tidak dalam status menunggu');
    }
    if (!JENIS_BISA_MANUAL.includes(pembayaran.jenis)) {
      throw new BadRequestException(
        'Pembayaran bulanan dan biaya kursus hanya bisa disetujui otomatis lewat QRIS, tidak lewat approval manual.',
      );
    }

    return this.terapkanApprove(pembayaran);
  }

  async tolakPembayaran(
    id_pembayaran: number,
    catatan: string,
  ): Promise<Pembayaran> {
    const pembayaran = await this.pembayaranRepo.findOne({
      where: { id_pembayaran },
    });
    if (!pembayaran) throw new NotFoundException('Pembayaran tidak ditemukan');
    if (!JENIS_BISA_MANUAL.includes(pembayaran.jenis)) {
      throw new BadRequestException(
        'Pembayaran bulanan dan biaya kursus tidak melalui approval manual sehingga tidak bisa ditolak lewat sini.',
      );
    }
    pembayaran.status = StatusPembayaran.DITOLAK;
    pembayaran.catatan = catatan;
    return this.pembayaranRepo.save(pembayaran);
  }

  async getRiwayat(pendaftaran_id: number): Promise<Pembayaran[]> {
    return this.pembayaranRepo.find({
      where: { pendaftaran: { id_pendaftaran: pendaftaran_id } },
      order: { tanggal_input: 'DESC' },
    });
  }

  async getRiwayatByPeserta(peserta_id: number): Promise<Pembayaran[]> {
    return this.pembayaranRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.pendaftaran', 'pend')
      .leftJoinAndSelect('pend.peserta', 'mhs')
      .where('mhs.id_peserta = :id', { id: peserta_id })
      .orderBy('p.tanggal_input', 'DESC')
      .getMany();
  }

  async getRiwayatByToken(token_publik: string): Promise<Pembayaran[]> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { token_publik },
    });
    if (!pendaftaran) throw new NotFoundException('Token tidak valid');
    return this.pembayaranRepo.find({
      where: { pendaftaran: { id_pendaftaran: pendaftaran.id_pendaftaran } },
      order: { tanggal_input: 'DESC' },
    });
  }

  async getStatusPembayaranPendaftaran(pendaftaran_id: number): Promise<{
    sudah_bayar_pendaftaran: boolean;
    sudah_bayar_kursus: boolean;
    sudah_bayar_bulan_ini: boolean;
    bulan_ini: string;
  }> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: pendaftaran_id },
    });
    if (!pendaftaran)
      throw new NotFoundException('Pendaftaran tidak ditemukan');

    const bulan_ini = new Date().toISOString().slice(0, 7);
    const riwayat = await this.pembayaranRepo.find({
      where: { pendaftaran: { id_pendaftaran: pendaftaran_id } },
    });

    const sudah_bayar_pendaftaran = riwayat.some(
      (r) =>
        r.jenis === JenisPembayaran.PENDAFTARAN &&
        r.status === StatusPembayaran.APPROVED,
    );
    const sudah_bayar_kursus = riwayat.some(
      (r) =>
        r.jenis === JenisPembayaran.BIAYA_KURSUS &&
        r.status === StatusPembayaran.APPROVED,
    );
    const sudah_bayar_bulan_ini = riwayat.some(
      (r) =>
        r.jenis === JenisPembayaran.BULANAN &&
        r.status === StatusPembayaran.APPROVED &&
        r.bulan_tagihan === bulan_ini,
    );

    return {
      sudah_bayar_pendaftaran,
      sudah_bayar_kursus,
      sudah_bayar_bulan_ini,
      bulan_ini,
    };
  }

  async getStatusQris(id_pembayaran: number) {
    let p = await this.pembayaranRepo.findOne({
      where: { id_pembayaran },
      relations: ['pendaftaran'],
    });
    if (!p) throw new NotFoundException('Pembayaran tidak ditemukan');

    if (
      p.status === StatusPembayaran.MENUNGGU &&
      p.midtrans_order_id
    ) {
      try {
        const midtransStatus =
          await this.midtransService.checkTransactionStatus(
            p.midtrans_order_id,
          );
        const sukses =
          midtransStatus.transaction_status === 'settlement' ||
          (midtransStatus.transaction_status === 'capture' &&
            midtransStatus.fraud_status === 'accept');
        if (sukses) {
          p.catatan = 'Dibayar & disetujui otomatis via QRIS Midtrans';
          await this.terapkanApprove(p);
        }
      } catch (e) {}
    }

    return p;
  }

  private validasiJenis(program: JenisProgram, jenis: JenisPembayaran) {
    const ppktJenis = [
      JenisPembayaran.PENDAFTARAN,
      JenisPembayaran.GEDUNG,
      JenisPembayaran.BULANAN,
    ];
    const privatJenis = [
      JenisPembayaran.PENDAFTARAN,
      JenisPembayaran.BIAYA_KURSUS,
    ];

    if (program === JenisProgram.PPKT && !ppktJenis.includes(jenis))
      throw new BadRequestException(
        `Jenis pembayaran "${jenis}" tidak valid untuk PPKT`,
      );
    if (program === JenisProgram.PRIVAT && !privatJenis.includes(jenis))
      throw new BadRequestException(
        `Jenis pembayaran "${jenis}" tidak valid untuk Privat`,
      );
  }

  async buatTagihanKursusPrivat(
    pendaftaran_id: number,
  ): Promise<Pembayaran | null> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: pendaftaran_id },
    });
    if (!pendaftaran || pendaftaran.program !== JenisProgram.PRIVAT)
      return null;

    const sudahAda = await this.pembayaranRepo.findOne({
      where: {
        pendaftaran: { id_pendaftaran: pendaftaran_id },
        jenis: JenisPembayaran.BIAYA_KURSUS,
      },
    });
    if (sudahAda) return sudahAda;

    const tarifKursus = await this.tarifService.getNominal(
      JenisProgram.PRIVAT,
      JenisPembayaran.BIAYA_KURSUS,
    );
    if (!tarifKursus) return null;

    try {
      return await this.pembayaranRepo.save({
        pendaftaran: { id_pendaftaran: pendaftaran_id },
        jenis: JenisPembayaran.BIAYA_KURSUS,
        nominal: tarifKursus,
        status: StatusPembayaran.MENUNGGU,
      });
    } catch (e) {
      if (this.isUniqueViolation(e)) {
        const existing = await this.pembayaranRepo.findOne({
          where: {
            pendaftaran: { id_pendaftaran: pendaftaran_id },
            jenis: JenisPembayaran.BIAYA_KURSUS,
          },
        });
        if (existing) return existing;
      }
      throw e;
    }
  }

  private isUniqueViolation(e: unknown): boolean {
    return (
      e instanceof QueryFailedError &&
      (e as any).code === '23505'
    );
  }

  async cekSudahLunasKursusPrivat(pendaftaran_id: number): Promise<boolean> {
    const bayar = await this.pembayaranRepo.findOne({
      where: {
        pendaftaran: { id_pendaftaran: pendaftaran_id },
        jenis: JenisPembayaran.BIAYA_KURSUS,
        status: StatusPembayaran.APPROVED,
      },
    });
    return !!bayar;
  }

  private async cekKepemilikanPendaftaran(
    pendaftaran_id: number,
    akun_id: number,
  ): Promise<Pendaftaran> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: pendaftaran_id },
      relations: ['peserta', 'peserta.akun'],
    });
    if (!pendaftaran)
      throw new NotFoundException('Pendaftaran tidak ditemukan');
    if (pendaftaran.peserta?.akun?.id_akun !== akun_id) {
      throw new BadRequestException('Akses pendaftaran tidak sah');
    }
    return pendaftaran;
  }

  private generateBulanRange(mulai: Date, akhir: Date): string[] {
    const hasil: string[] = [];
    let y = mulai.getFullYear();
    let m = mulai.getMonth();
    const yAkhir = akhir.getFullYear();
    const mAkhir = akhir.getMonth();

    while (y < yAkhir || (y === yAkhir && m <= mAkhir)) {
      hasil.push(`${y}-${String(m + 1).padStart(2, '0')}`);
      m++;
      if (m > 11) {
        m = 0;
        y++;
      }
    }
    return hasil;
  }

  private async buatSemuaTagihanBulanan(
    pendaftaran_id: number,
    pendaftaran: Pendaftaran,
  ): Promise<Pembayaran> {
    const tarif = await this.tarifService.getNominal(
      JenisProgram.PPKT,
      JenisPembayaran.BULANAN,
    );
    if (tarif === null) {
      throw new BadRequestException(
        'Tarif SPP bulanan belum dikonfigurasi. Hubungi admin.',
      );
    }

    const mulai = pendaftaran.tanggal_daftar
      ? new Date(pendaftaran.tanggal_daftar)
      : new Date();
    const sekarang = new Date();
    const daftarBulan = this.generateBulanRange(mulai, sekarang);

    let tagihanTerakhir: Pembayaran | null = null;
    for (const bulan of daftarBulan) {
      let existing = await this.pembayaranRepo.findOne({
        where: {
          pendaftaran: { id_pendaftaran: pendaftaran_id },
          jenis: JenisPembayaran.BULANAN,
          bulan_tagihan: bulan,
        },
      });
      if (!existing) {
        try {
          existing = await this.pembayaranRepo.save({
            pendaftaran: { id_pendaftaran: pendaftaran_id },
            jenis: JenisPembayaran.BULANAN,
            nominal: tarif,
            bulan_tagihan: bulan,
            status: StatusPembayaran.MENUNGGU,
          });
        } catch (e) {
          if (this.isUniqueViolation(e)) {
            existing = await this.pembayaranRepo.findOne({
              where: {
                pendaftaran: { id_pendaftaran: pendaftaran_id },
                jenis: JenisPembayaran.BULANAN,
                bulan_tagihan: bulan,
              },
            });
          } else {
            throw e;
          }
        }
      }
      tagihanTerakhir = existing;
    }

    return tagihanTerakhir!;
  }

  // --- Dipakai sertifikat.service.ts sebagai salah satu syarat kelulusan:
  // peserta gak boleh masih punya tagihan yang belum lunas (menunggu/ditolak)
  // pas mau digenerate sertifikatnya.
  async cekSemuaLunas(pendaftaran_id: number): Promise<{ lunas: boolean; alasan: string[] }> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: pendaftaran_id },
    });
    if (!pendaftaran) return { lunas: false, alasan: ['Pendaftaran tidak ditemukan'] };

    // Pastikan tagihan bulan-bulan berjalan udah ke-generate semua dulu,
    // biar gak ada bulan yang "belum sempat dibuat" jadi kelolosan dianggap lunas.
    if (pendaftaran.program === JenisProgram.PPKT && pendaftaran.status === StatusPendaftaran.AKTIF) {
      await this.buatSemuaTagihanBulanan(pendaftaran_id, pendaftaran);
    }

    const belumLunas = await this.pembayaranRepo.find({
      where: [
        { pendaftaran: { id_pendaftaran: pendaftaran_id }, status: StatusPembayaran.MENUNGGU },
        { pendaftaran: { id_pendaftaran: pendaftaran_id }, status: StatusPembayaran.DITOLAK },
      ],
    });

    if (belumLunas.length === 0) return { lunas: true, alasan: [] };

    const alasan = belumLunas.map((p) => {
      const label =
        p.jenis === JenisPembayaran.BULANAN && p.bulan_tagihan
          ? `SPP bulan ${p.bulan_tagihan}`
          : p.jenis;
      return `Tagihan ${label} belum lunas (status: ${p.status})`;
    });
    return { lunas: false, alasan };
  }

  async buatTagihanLanjutanOtomatis(pendaftaran_id: number): Promise<void> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: pendaftaran_id },
    });
    if (!pendaftaran) return;

    if (pendaftaran.program === JenisProgram.PRIVAT) {
      await this.buatTagihanKursusPrivat(pendaftaran_id);
    } else if (pendaftaran.program === JenisProgram.PPKT) {
      await this.buatSemuaTagihanBulanan(pendaftaran_id, pendaftaran);
    }
  }

  async buatOrGetTagihanBulananSaya(
    pendaftaran_id: number,
    akun_id: number,
  ): Promise<Pembayaran> {
    const pendaftaran = await this.cekKepemilikanPendaftaran(
      pendaftaran_id,
      akun_id,
    );
    if (pendaftaran.program !== JenisProgram.PPKT) {
      throw new BadRequestException(
        'Tagihan bulanan hanya berlaku untuk program PPKT',
      );
    }
    if (pendaftaran.status !== StatusPendaftaran.AKTIF) {
      throw new BadRequestException('Pendaftaran belum aktif');
    }

    return this.buatSemuaTagihanBulanan(pendaftaran_id, pendaftaran);
  }

  async buatOrGetTagihanKursusPrivatSaya(
    pendaftaran_id: number,
    akun_id: number,
  ): Promise<Pembayaran> {
    const pendaftaran = await this.cekKepemilikanPendaftaran(
      pendaftaran_id,
      akun_id,
    );
    if (pendaftaran.program !== JenisProgram.PRIVAT) {
      throw new BadRequestException(
        'Tagihan ini hanya berlaku untuk program Privat',
      );
    }
    if (pendaftaran.status !== StatusPendaftaran.AKTIF) {
      throw new BadRequestException('Pendaftaran belum aktif');
    }

    const dibuat = await this.buatTagihanKursusPrivat(pendaftaran_id);
    if (!dibuat) {
      throw new BadRequestException(
        'Tagihan belum bisa dibuat. Pastikan tarif biaya kursus sudah dikonfigurasi, atau hubungi admin.',
      );
    }
    return dibuat;
  }
}