import {
  Controller, Get, Patch, Body, Param, UseGuards, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AbsensiPPKT, StatusKehadiran } from './absensi-ppkt.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../akun/akun.entity';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('absensi')
export class AbsensiController {
  constructor(
    @InjectRepository(AbsensiPPKT)
    private absensiRepo: Repository<AbsensiPPKT>,
  ) {}

  @Get('ppkt/rekap/:pendaftaran_id')
  async rekapKehadiran(@Param('pendaftaran_id') id: string) {
    const list = await this.absensiRepo.find({
      where    : { pendaftaran: { id_pendaftaran: +id } },
      relations: ['pertemuan', 'pertemuan.kelas'],
    });

    const total       = list.length;
    const hadir       = list.filter(a => a.status === StatusKehadiran.HADIR).length;
    const tidak_hadir = list.filter(a => a.status === StatusKehadiran.TIDAK_HADIR).length;
    const izin        = list.filter(a => a.status === StatusKehadiran.IZIN).length;
    const sakit       = list.filter(a => a.status === StatusKehadiran.SAKIT).length;

    return {
      pendaftaran_id  : +id,
      total, hadir, tidak_hadir, izin, sakit,
      persentase_hadir: total > 0 ? Math.round((hadir / total) * 100) : 0,
      detail          : list,
    };
  }

  @Get('ppkt/rekap/:pendaftaran_id/kelas/:kelas_id')
  async rekapPerKelas(
    @Param('pendaftaran_id') pendaftaran_id: string,
    @Param('kelas_id') kelas_id: string,
  ) {
    const list = await this.absensiRepo.find({
      where: {
        pendaftaran: { id_pendaftaran: +pendaftaran_id },
        pertemuan  : { kelas: { id_kelas: +kelas_id } },
      },
      relations: ['pertemuan', 'pertemuan.kelas'],
    });

    const hadir = list.filter(a => a.status === StatusKehadiran.HADIR).length;
    return {
      kelas_id  : +kelas_id,
      total     : list.length,
      hadir,
      persentase: list.length > 0 ? Math.round((hadir / list.length) * 100) : 0,
      detail    : list,
    };
  }

  @Roles(Role.ADMIN)
  @Get('ppkt/peserta/:pendaftaran_id')
  async getAbsensiPeserta(@Param('pendaftaran_id') id: string) {
    const list = await this.absensiRepo.find({
      where    : { pendaftaran: { id_pendaftaran: +id } },
      relations: ['pertemuan', 'pertemuan.kelas'],
      order    : { pertemuan: { tanggal: 'ASC' } } as any,
    });
    return list;
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  async updateAbsensi(
    @Param('id') id: string,
    @Body('status') status: StatusKehadiran,
    @Body('catatan_admin') catatan_admin?: string,
  ) {
    if (!Object.values(StatusKehadiran).includes(status)) {
      throw new BadRequestException(
        `Status tidak valid. Gunakan: ${Object.values(StatusKehadiran).join(', ')}`,
      );
    }

    const absensi = await this.absensiRepo.findOne({
      where    : { id_absensi: +id },
      relations: ['pertemuan', 'pendaftaran'],
    });
    if (!absensi) throw new NotFoundException('Data absensi tidak ditemukan');

    const statusLama = absensi.status;
    absensi.status = status;
    await this.absensiRepo.save(absensi);

    return {
      ...absensi,
      status_lama: statusLama,
      pesan      : `Status absensi berhasil diubah dari "${statusLama}" menjadi "${status}"`,
    };
  }

  @Roles(Role.ADMIN)
  @Patch('pertemuan/:pertemuan_id/bulk')
  async bulkUpdateAbsensi(
    @Param('pertemuan_id') pertemuan_id: string,
    @Body('updates') updates: { id_absensi: number; status: StatusKehadiran }[],
  ) {
    if (!Array.isArray(updates) || updates.length === 0) {
      throw new BadRequestException('updates harus berupa array yang tidak kosong');
    }

    const results: AbsensiPPKT[] = [];
    for (const u of updates) {
      if (!Object.values(StatusKehadiran).includes(u.status)) continue;
      const absensi = await this.absensiRepo.findOne({ where: { id_absensi: u.id_absensi } });
      if (!absensi) continue;
      absensi.status = u.status;
      results.push(await this.absensiRepo.save(absensi));
    }

    return { updated: results.length, data: results };
  }
}