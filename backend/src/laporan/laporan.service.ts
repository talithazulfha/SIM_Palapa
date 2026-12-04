import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Pendaftaran, StatusPendaftaran } from '../pendaftaran/pendaftaran.entity';
import { Pembayaran, StatusPembayaran } from '../pembayaran/pembayaran.entity';
import { InstrukturPendaftaran } from '../instruktur/instruktur-pendaftaran.entity';

@Injectable()
export class LaporanService {
  constructor(
    @InjectRepository(Pendaftaran) private pendaftaranRepo: Repository<Pendaftaran>,
    @InjectRepository(Pembayaran)  private pembayaranRepo: Repository<Pembayaran>,
    @InjectRepository(InstrukturPendaftaran) private instrukturPendaftaranRepo: Repository<InstrukturPendaftaran>,
  ) {}

  async summary() {
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const total_pendapatan = await this.pembayaranRepo
      .createQueryBuilder('p')
      .select('SUM(p.nominal)', 'total')
      .where('p.status = :status', { status: StatusPembayaran.APPROVED })
      .getRawOne()
      .then(r => Number(r?.total || 0));

    const pendaftaran_bulan_ini = await this.pendaftaranRepo
      .createQueryBuilder('p')
      .where('p.tanggal_daftar >= :from', { from: firstDayOfMonth })
      .getCount();

    const total_aktif   = await this.pendaftaranRepo.count({ where: { status: StatusPendaftaran.AKTIF } });
    const total_selesai = await this.pendaftaranRepo.count({ where: { status: StatusPendaftaran.SELESAI } });

    return { total_pendapatan, pendaftaran_bulan_ini, total_aktif, total_selesai };
  }

  async pendaftaranPerBulan() {
    const rows = await this.pendaftaranRepo
      .createQueryBuilder('p')
      .select("TO_CHAR(p.tanggal_daftar, 'YYYY-MM')", 'bulan')
      .addSelect('COUNT(*)', 'jumlah')
      .groupBy("TO_CHAR(p.tanggal_daftar, 'YYYY-MM')")
      .orderBy("TO_CHAR(p.tanggal_daftar, 'YYYY-MM')", 'DESC')
      .limit(12)
      .getRawMany();
    return rows.reverse();
  }

  async pendapatanPerBulan() {
    const rows = await this.pembayaranRepo
      .createQueryBuilder('p')
      .select("TO_CHAR(p.tanggal_input, 'YYYY-MM')", 'bulan')
      .addSelect('SUM(p.nominal)', 'total')
      .where('p.status = :status', { status: StatusPembayaran.APPROVED })
      .groupBy("TO_CHAR(p.tanggal_input, 'YYYY-MM')")
      .orderBy("TO_CHAR(p.tanggal_input, 'YYYY-MM')", 'DESC')
      .limit(12)
      .getRawMany();
    return rows.reverse();
  }

  async realtimeStats() {
    const [totalPendaftar, aktif, menunggu, selesai, totalInstruktur] = await Promise.all([
      this.pendaftaranRepo.count(),
      this.pendaftaranRepo.count({ where: { status: StatusPendaftaran.AKTIF } }),
      this.pendaftaranRepo.count({ where: { status: StatusPendaftaran.MENUNGGU_PEMBAYARAN } }),
      this.pendaftaranRepo.count({ where: { status: StatusPendaftaran.SELESAI } }),
      this.pendaftaranRepo.manager
        .query('SELECT COUNT(*) FROM instruktur WHERE aktif = true')
        .then((r: any[]) => Number(r[0]?.count || 0))
        .catch(() => 0),
    ]);

    return { totalPendaftar, aktif, menunggu, selesai, totalInstruktur, timestamp: new Date().toISOString() };
  }

  async instrukturPrivatAktif() {
    const rows = await this.instrukturPendaftaranRepo
      .createQueryBuilder('ip')
      .leftJoin('ip.instruktur', 'ins')
      .leftJoin('ins.akun', 'akun')
      .leftJoin('ip.pendaftaran', 'pend')
      .select('pend.id_pendaftaran', 'pendaftaran_id')
      .addSelect('akun.nama', 'nama_instruktur')
      .where('ip.is_aktif = true')
      .getRawMany();

    return rows as { pendaftaran_id: number; nama_instruktur: string }[];
  }

  async exportPendaftaran(program?: string, status?: string) {
    const qb = this.pendaftaranRepo
      .createQueryBuilder('pend')
      .leftJoinAndSelect('pend.peserta', 'mhs')
      .leftJoinAndSelect('mhs.akun', 'akun')
      .orderBy('pend.tanggal_daftar', 'DESC');

    if (program) qb.andWhere('pend.program = :program', { program });
    if (status)  qb.andWhere('pend.status = :status', { status });

    const data = await qb.getMany();

    return data.map((p, i) => ({
      No              : i + 1,
      No_Identitas    : p.nomor_identitas || '—',
      Nama            : p.peserta?.akun?.nama || '—',
      No_HP           : p.peserta?.akun?.no_hp || '—',
      Program         : p.program?.toUpperCase(),
      Status          : p.status,
      Sertifikat      : (p as any).sertifikat_generated ? 'Sudah Terbit' : 'Belum',
      Tanggal_Daftar  : p.tanggal_daftar
        ? new Date(p.tanggal_daftar).toLocaleDateString('id-ID')
        : '—',
    }));
  }

  async exportKeuangan(bulan_dari?: string, bulan_sampai?: string) {
    const qb = this.pembayaranRepo
      .createQueryBuilder('pmb')
      .leftJoinAndSelect('pmb.pendaftaran', 'pend')
      .leftJoinAndSelect('pend.peserta', 'mhs')
      .leftJoinAndSelect('mhs.akun', 'akun')
      .where('pmb.status = :status', { status: StatusPembayaran.APPROVED })
      .orderBy('pmb.tanggal_approved', 'DESC');

    if (bulan_dari) {
      qb.andWhere('pmb.tanggal_approved >= :dari', { dari: new Date(bulan_dari + '-01') });
    }
    if (bulan_sampai) {
      const tgl = new Date(bulan_sampai + '-01');
      tgl.setMonth(tgl.getMonth() + 1);
      qb.andWhere('pmb.tanggal_approved < :sampai', { sampai: tgl });
    }

    const data = await qb.getMany();

    return data.map((p, i) => ({
      No              : i + 1,
      No_Kwitansi     : p.nomor_kwitansi || '—',
      Nama            : p.pendaftaran?.peserta?.akun?.nama || '—',
      Program         : p.pendaftaran?.program?.toUpperCase() || '—',
      Jenis           : p.jenis,
      Bulan_Tagihan   : p.bulan_tagihan || '—',
      Nominal         : p.nominal,
      Tanggal_Approved: p.tanggal_approved
        ? new Date(p.tanggal_approved).toLocaleDateString('id-ID')
        : '—',
    }));
  }

  async exportSDM() {
    const [pesertaRaw, instrukturRaw] = await Promise.all([
      this.pendaftaranRepo.manager
        .query(`
          SELECT m.id_peserta, a.nama, a.no_hp, a.email,
                 m.ktp_url, m.kk_url, m.ijazah_url, m.pas_foto_url,
                 a.status_aktif
          FROM peserta m
          JOIN akun a ON a.id_akun = m.akun_id
          ORDER BY a.nama ASC
        `)
        .catch(() => []),
      this.pendaftaranRepo.manager
        .query(`
          SELECT i.id_instruktur, a.nama, a.no_hp, a.email,
                 i.ttd_url, i.aktif
          FROM instruktur i
          JOIN akun a ON a.id_akun = i.akun_id
          ORDER BY a.nama ASC
        `)
        .catch(() => []),
    ]);

    const peserta = (pesertaRaw as any[]).map((m, i) => {
      const dok = [m.ktp_url, m.kk_url, m.ijazah_url, m.pas_foto_url].filter(Boolean).length;
      return {
        No            : i + 1,
        Nama          : m.nama,
        No_HP         : m.no_hp || '—',
        Email         : m.email || '—',
        Dokumen_Lengkap: `${dok}/4`,
        Status        : m.status_aktif ? 'Aktif' : 'Nonaktif',
      };
    });

    const instruktur = (instrukturRaw as any[]).map((ins, i) => ({
      No          : i + 1,
      Nama        : ins.nama,
      No_HP       : ins.no_hp || '—',
      Email       : ins.email || '—',
      TTD         : ins.ttd_url ? 'Ada' : 'Belum',
      Status      : ins.aktif ? 'Aktif' : 'Nonaktif',
    }));

    return { peserta, instruktur };
  }

  async pendaftaranPerTahun() {
    const rows = await this.pendaftaranRepo
      .createQueryBuilder('p')
      .select("TO_CHAR(p.tanggal_daftar, 'YYYY')", 'tahun')
      .addSelect(`COUNT(*) FILTER (WHERE p.program = 'ppkt')`, 'jumlah_ppkt')
      .groupBy("TO_CHAR(p.tanggal_daftar, 'YYYY')")
      .orderBy("TO_CHAR(p.tanggal_daftar, 'YYYY')", 'DESC')
      .limit(5)
      .getRawMany();
    return rows.reverse();
  }

  async alumniPerTahun() {
    const rows = await this.pendaftaranRepo
      .createQueryBuilder('p')
      .select("TO_CHAR(p.tanggal_selesai, 'YYYY')", 'tahun')
      .addSelect(`COUNT(*) FILTER (WHERE p.program = 'ppkt')`, 'alumni_ppkt')
      .addSelect(`COUNT(*) FILTER (WHERE p.program = 'privat')`, 'alumni_privat')
      .where('p.status = :selesai', { selesai: StatusPendaftaran.SELESAI })
      .andWhere('p.tanggal_selesai IS NOT NULL')
      .groupBy("TO_CHAR(p.tanggal_selesai, 'YYYY')")
      .orderBy("TO_CHAR(p.tanggal_selesai, 'YYYY')", 'DESC')
      .limit(5)
      .getRawMany();
    return rows.reverse();
  }

  async pendapatanPerTahun() {
    const rows = await this.pembayaranRepo
      .createQueryBuilder('p')
      .select("TO_CHAR(p.tanggal_input, 'YYYY')", 'tahun')
      .addSelect('SUM(p.nominal)', 'total')
      .where('p.status = :status', { status: StatusPembayaran.APPROVED })
      .groupBy("TO_CHAR(p.tanggal_input, 'YYYY')")
      .orderBy("TO_CHAR(p.tanggal_input, 'YYYY')", 'DESC')
      .limit(5)
      .getRawMany();
    return rows.reverse();
  }
  }
