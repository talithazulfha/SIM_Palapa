import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository, IsNull } from 'typeorm';
import { Materi } from './materi.entity';
import { Instruktur } from '../instruktur/instruktur.entity';
import { Pendaftaran, JenisProgram } from '../pendaftaran/pendaftaran.entity';
import { Pertemuan } from '../pertemuan/pertemuan.entity';
import { InstrukturPendaftaran } from '../instruktur/instruktur-pendaftaran.entity';
import { InstrukturKelas } from '../instruktur/instruktur-kelas.entity';
import { Pembayaran, JenisPembayaran, StatusPembayaran } from '../pembayaran/pembayaran.entity';
import { UploadMateriDto } from './dto/upload-materi.dto';

@Injectable()
export class MateriService {
  constructor(
    @InjectRepository(Materi)
    private materiRepo: Repository<Materi>,

    @InjectRepository(Instruktur)
    private instrukturRepo: Repository<Instruktur>,

    @InjectRepository(Pendaftaran)
    private pendaftaranRepo: Repository<Pendaftaran>,

    @InjectRepository(Pertemuan)
    private pertemuanRepo: Repository<Pertemuan>,

    @InjectRepository(InstrukturPendaftaran)
    private instrukturPendaftaranRepo: Repository<InstrukturPendaftaran>,

    @InjectRepository(InstrukturKelas)
    private instrukturKelasRepo: Repository<InstrukturKelas>,

    @InjectRepository(Pembayaran)
    private pembayaranRepo: Repository<Pembayaran>,
  ) {}

  async upload(
    dto: UploadMateriDto,
    akun_id: number,
    role: string,
  ): Promise<Materi> {
    let instrukturId: number | null = null;

    if (role === 'instruktur') {
      const instruktur = await this.instrukturRepo.findOne({
        where: { akun: { id_akun: akun_id } },
      });
      if (!instruktur)
        throw new NotFoundException('Data instruktur tidak ditemukan');
      instrukturId = instruktur.id_instruktur;
    }

    const materi: DeepPartial<Materi> = {
      kelas: { id_kelas: dto.kelas_id } as any,
      instruktur: instrukturId
        ? ({ id_instruktur: instrukturId } as any)
        : null,
      judul: dto.judul,
      deskripsi: dto.deskripsi ?? undefined,
      file_url: dto.file_url ?? undefined,
      link_url: dto.link_url ?? undefined,
      pertemuan_ke: dto.pertemuan_ke ?? undefined,
    };

    return this.materiRepo.save(materi);
  }

  async update(id: number, dto: Partial<UploadMateriDto>): Promise<Materi> {
    const materi = await this.materiRepo.findOne({ where: { id_materi: id } });
    if (!materi) throw new NotFoundException('Materi tidak ditemukan');
    if (dto.judul !== undefined) materi.judul = dto.judul;
    if (dto.deskripsi !== undefined) materi.deskripsi = dto.deskripsi;
    if (dto.file_url !== undefined) materi.file_url = dto.file_url;
    if (dto.link_url !== undefined) materi.link_url = dto.link_url;
    if (dto.pertemuan_ke !== undefined) materi.pertemuan_ke = dto.pertemuan_ke!;
    return this.materiRepo.save(materi);
  }

  async hapus(id: number): Promise<{ message: string }> {
    const materi = await this.materiRepo.findOne({ where: { id_materi: id } });
    if (!materi) throw new NotFoundException('Materi tidak ditemukan');
    materi.aktif = false;
    await this.materiRepo.save(materi);
    return { message: 'Materi berhasil dihapus' };
  }

  async getMateriPPKT(kelas_id: number): Promise<Materi[]> {
    return this.materiRepo.find({
      where: { kelas: { id_kelas: kelas_id }, aktif: true },
      order: { pertemuan_ke: 'ASC', created_at: 'ASC' },
    });
  }

  async getMateriPrivat(
    pendaftaran_id: number,
    kelas_id: number,
  ): Promise<{ materi: Materi; unlocked: boolean; alasan_terkunci?: string }[]> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: pendaftaran_id },
    });
    if (!pendaftaran)
      throw new NotFoundException('Pendaftaran tidak ditemukan');
    if (pendaftaran.program !== JenisProgram.PRIVAT) {
      throw new ForbiddenException('Endpoint ini hanya untuk program Privat');
    }

    const instrukturAktif = await this.instrukturPendaftaranRepo.findOne({
      where: {
        pendaftaran: { id_pendaftaran: pendaftaran_id },
        is_aktif: true,
      },
    });

    const jumlahPertemuan = await this.pertemuanRepo.count({
      where: {
        pendaftaran: { id_pendaftaran: pendaftaran_id },
        kelas: { id_kelas: kelas_id },
      },
    });

    const semuaMateri = await this.materiRepo
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.kelas', 'kelas')
      .leftJoinAndSelect('m.instruktur', 'instruktur')
      .where('kelas.id_kelas = :kelas_id', { kelas_id })
      .andWhere('m.aktif = true')
      .andWhere(
        instrukturAktif
          ? '(m.instruktur_id = :instruktur_id OR m.instruktur_id IS NULL)'
          : 'm.instruktur_id IS NULL',
        instrukturAktif
          ? { instruktur_id: instrukturAktif.instruktur.id_instruktur }
          : {},
      )
      .orderBy('m.pertemuan_ke', 'ASC')
      .addOrderBy('m.created_at', 'ASC')
      .getMany();

    if (jumlahPertemuan >= 1) {
      const riwayatPembayaran = await this.pembayaranRepo.findOne({
        where: {
          pendaftaran: { id_pendaftaran: pendaftaran_id },
          jenis: JenisPembayaran.BIAYA_KURSUS,
          status: StatusPembayaran.APPROVED,
        },
      });
      if (!riwayatPembayaran) {
        return semuaMateri.map((m) => ({
          materi: m,
          unlocked: m.pertemuan_ke === null || m.pertemuan_ke <= 1,
          alasan_terkunci:
            m.pertemuan_ke !== null && m.pertemuan_ke > 1
              ? 'Harap selesaikan pembayaran biaya kursus privat untuk mengakses materi ini'
              : undefined,
        }));
      }
    }

    return semuaMateri.map((m) => ({
      materi: m,
      unlocked: m.pertemuan_ke === null || m.pertemuan_ke <= jumlahPertemuan,
    }));
  }

  async getAllByKelas(
    kelas_id: number,
    akun_id?: number,
    role?: string,
  ): Promise<Materi[]> {
    if (!akun_id || role === 'admin') {
      return this.materiRepo.find({
        where: { kelas: { id_kelas: kelas_id }, aktif: true },
        order: { pertemuan_ke: 'ASC' },
      });
    }

    const instruktur = await this.instrukturRepo.findOne({
      where: { akun: { id_akun: akun_id } },
    });
    if (!instruktur) {
      return this.materiRepo.find({
        where: { kelas: { id_kelas: kelas_id }, aktif: true },
        order: { pertemuan_ke: 'ASC' },
      });
    }

    const assignPPKT = await this.instrukturKelasRepo.findOne({
      where: {
        instruktur: { id_instruktur: instruktur.id_instruktur },
        kelas: { id_kelas: kelas_id },
        is_aktif: true,
      },
    });

    if (assignPPKT) {
      return this.materiRepo.find({
        where: { kelas: { id_kelas: kelas_id }, aktif: true },
        order: { pertemuan_ke: 'ASC' },
      });
    }

    return this.materiRepo
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.kelas', 'kelas')
      .leftJoinAndSelect('m.instruktur', 'instruktur')
      .where('kelas.id_kelas = :kelas_id', { kelas_id })
      .andWhere('m.aktif = true')
      .andWhere(
        '(m.instruktur_id = :instruktur_id OR m.instruktur_id IS NULL)',
        { instruktur_id: instruktur.id_instruktur },
      )
      .orderBy('m.pertemuan_ke', 'ASC')
      .getMany();
  }
}