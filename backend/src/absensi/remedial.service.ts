import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { PenugasanRemedial } from './penugasan-remedial.entity';
import { AbsensiPPKT, StatusKehadiran } from './absensi-ppkt.entity';
import { Pertemuan } from '../pertemuan/pertemuan.entity';
import {
  Pendaftaran,
  JenisProgram,
  StatusPendaftaran,
} from '../pendaftaran/pendaftaran.entity';
import { TugaskanRemedialDto, InputAbsensiRemedialDto } from './dto/remedial.dto';

@Injectable()
export class RemedialService {
  constructor(
    @InjectRepository(PenugasanRemedial)
    private remedialRepo: Repository<PenugasanRemedial>,
    @InjectRepository(AbsensiPPKT)
    private absensiRepo: Repository<AbsensiPPKT>,
    @InjectRepository(Pertemuan)
    private pertemuanRepo: Repository<Pertemuan>,
    @InjectRepository(Pendaftaran)
    private pendaftaranRepo: Repository<Pendaftaran>,
  ) {}

  async adminTugaskan(dto: TugaskanRemedialDto): Promise<PenugasanRemedial> {
    const pendaftaran = await this.pendaftaranRepo.findOne({
      where: { id_pendaftaran: dto.pendaftaran_id },
    });
    if (!pendaftaran) throw new NotFoundException('Pendaftaran tidak ditemukan');
    if (pendaftaran.program !== JenisProgram.PPKT) {
      throw new BadRequestException('Penugasan remedial hanya untuk peserta PPKT');
    }
    if (pendaftaran.status !== StatusPendaftaran.AKTIF) {
      throw new BadRequestException('Pendaftaran tidak dalam status aktif');
    }

    const penugasan = this.remedialRepo.create({
      pendaftaran: { id_pendaftaran: dto.pendaftaran_id } as any,
      kelas: { id_kelas: dto.kelas_id } as any,
      instruktur: { id_instruktur: dto.instruktur_id } as any,
      catatan: dto.catatan,
      aktif: true,
    });
    return this.remedialRepo.save(penugasan);
  }

  async adminNonaktifkan(id_penugasan: number): Promise<{ message: string }> {
    const penugasan = await this.remedialRepo.findOne({ where: { id_penugasan } });
    if (!penugasan) throw new NotFoundException('Penugasan tidak ditemukan');
    penugasan.aktif = false;
    await this.remedialRepo.save(penugasan);
    return { message: 'Penugasan remedial dinonaktifkan' };
  }

  async listUntukInstruktur(instruktur_id: number): Promise<PenugasanRemedial[]> {
    return this.remedialRepo.find({
      where: { instruktur: { id_instruktur: instruktur_id }, aktif: true },
      order: { created_at: 'DESC' },
    });
  }

  async listSemua(): Promise<PenugasanRemedial[]> {
    return this.remedialRepo.find({ order: { created_at: 'DESC' } });
  }

  // Dipakai admin untuk mengisi dropdown penugasan remedial: hanya peserta
  // PPKT aktif yang jumlah kehadirannya di suatu kelas masih kurang dari
  // target jumlah_pertemuan kelas tersebut.
  async pesertaKurangPertemuan(): Promise<
    {
      id_pendaftaran: number;
      nama: string;
      nomor_identitas: string | null;
      kelas_kurang: {
        id_kelas: number;
        nama: string;
        hadir: number;
        target: number;
        kurang: number;
      }[];
    }[]
  > {
    const semuaPPKT = await this.pendaftaranRepo.find({
      where: { program: JenisProgram.PPKT, status: StatusPendaftaran.AKTIF },
      relations: ['peserta', 'peserta.akun'],
    });

    const hasil: {
      id_pendaftaran: number;
      nama: string;
      nomor_identitas: string | null;
      kelas_kurang: {
        id_kelas: number;
        nama: string;
        hadir: number;
        target: number;
        kurang: number;
      }[];
    }[] = [];

    for (const p of semuaPPKT) {
      const absensiList = await this.absensiRepo.find({
        where: { pendaftaran: { id_pendaftaran: p.id_pendaftaran } },
        relations: ['pertemuan', 'pertemuan.kelas'],
      });

      const byKelas = new Map<number, { kelas: any; hadir: number }>();
      for (const a of absensiList) {
        const kelas = a.pertemuan?.kelas;
        if (!kelas) continue;
        if (!byKelas.has(kelas.id_kelas)) {
          byKelas.set(kelas.id_kelas, { kelas, hadir: 0 });
        }
        if (a.status === StatusKehadiran.HADIR) {
          byKelas.get(kelas.id_kelas)!.hadir++;
        }
      }

      const kelas_kurang: {
        id_kelas: number;
        nama: string;
        hadir: number;
        target: number;
        kurang: number;
      }[] = [];
      for (const { kelas, hadir } of byKelas.values()) {
        const target = kelas.jumlah_pertemuan;
        if (target && hadir < target) {
          kelas_kurang.push({
            id_kelas: kelas.id_kelas,
            nama: kelas.nama,
            hadir,
            target,
            kurang: target - hadir,
          });
        }
      }

      if (kelas_kurang.length > 0) {
        hasil.push({
          id_pendaftaran: p.id_pendaftaran,
          nama: p.peserta.akun.nama,
          nomor_identitas: p.nomor_identitas || null,
          kelas_kurang,
        });
      }
    }

    return hasil;
  }

  // Instruktur yang ditugaskan menginput kehadiran susulan peserta.
  // Membuat pertemuan tambahan baru & absensi HADIR untuk peserta tsb.
  async instrukturInputAbsensi(
    instruktur_id: number,
    pendaftaran_id: number,
    dto: InputAbsensiRemedialDto,
  ): Promise<{ pertemuan: Pertemuan; absensi: AbsensiPPKT }> {
    const penugasan = await this.remedialRepo.findOne({
      where: {
        instruktur: { id_instruktur: instruktur_id },
        pendaftaran: { id_pendaftaran: pendaftaran_id },
        aktif: true,
      },
    });
    if (!penugasan) {
      throw new ForbiddenException(
        'Kamu tidak ditugaskan untuk menangani kehadiran susulan peserta ini',
      );
    }

    const jumlahSebelumnya = await this.pertemuanRepo.count({
      where: { kelas: { id_kelas: penugasan.kelas.id_kelas }, pendaftaran: IsNull() },
    });

    const pertemuan = this.pertemuanRepo.create({
      kelas: { id_kelas: penugasan.kelas.id_kelas } as any,
      instruktur: { id_instruktur: instruktur_id } as any,
      pendaftaran: undefined,
      pertemuan_ke: jumlahSebelumnya + 1,
      tanggal: dto.tanggal ? new Date(dto.tanggal) : new Date(),
      catatan: dto.catatan || 'Pertemuan tambahan (remedial kehadiran)',
    });
    const savedPertemuan = await this.pertemuanRepo.save(pertemuan);

    const absensi = this.absensiRepo.create({
      pertemuan: savedPertemuan as any,
      pendaftaran: { id_pendaftaran: pendaftaran_id } as any,
      status: StatusKehadiran.HADIR,
    });
    const savedAbsensi = await this.absensiRepo.save(absensi);

    return { pertemuan: savedPertemuan, absensi: savedAbsensi };
  }
}