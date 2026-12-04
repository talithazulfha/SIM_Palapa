import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PeriodePendaftaran } from './periode.entity';
import { JenisProgram } from '../pendaftaran/pendaftaran.entity';

@Injectable()
export class PeriodeService {
  constructor(
    @InjectRepository(PeriodePendaftaran)
    private periodeRepo: Repository<PeriodePendaftaran>,
  ) {}

  findAll() {
    return this.periodeRepo.find({ order: { tanggal_buka: 'DESC' } });
  }

  async findAktif(program: JenisProgram) {
    const today = new Date().toISOString().split('T')[0]; // Format YYYY-MM-DD
    return this.periodeRepo.createQueryBuilder('p')
      .where('p.program = :program', { program })
      .andWhere('p.aktif = true')
      .andWhere('p.tanggal_buka <= :today', { today })
      .andWhere('p.tanggal_tutup >= :today', { today })
      .getOne();
  }

  create(data: Partial<PeriodePendaftaran>) {
    return this.periodeRepo.save(this.periodeRepo.create(data));
  }

  async update(id: number, data: Partial<PeriodePendaftaran>) {
    const p = await this.periodeRepo.findOne({ where: { id_periode: id } });
    if (!p) throw new NotFoundException('Periode tidak ditemukan');
    Object.assign(p, data);
    return this.periodeRepo.save(p);
  }

  async remove(id: number) {
    await this.periodeRepo.delete(id);
  }
}