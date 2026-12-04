import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Kelas, JenisProgramKelas } from './kelas.entity';

@Injectable()
export class KelasService {
  constructor(@InjectRepository(Kelas) private repo: Repository<Kelas>) {}

  findAll(): Promise<Kelas[]> {
    return this.repo.find({ where: { aktif: true } });
  }

  findAllIncludeNonaktif(): Promise<Kelas[]> {
    return this.repo.find({ order: { id_kelas: 'ASC' } });
  }

  findByProgram(program: JenisProgramKelas): Promise<Kelas[]> {
    return this.repo.find({
      where: { jenis_program: program, aktif: true },
    });
  }

  async findOne(id: number): Promise<Kelas> {
    const m = await this.repo.findOne({ where: { id_kelas: id } });
    if (!m) throw new NotFoundException('Kelas tidak ditemukan');
    return m;
  }

  async create(
    nama: string,
    jenis_program: JenisProgramKelas,
    jumlah_pertemuan?: number | null,
  ): Promise<Kelas> {
    const existing = await this.repo.findOne({
      where: { nama, jenis_program, aktif: true },
    });
    if (existing) {
      throw new ConflictException(
        `Mata kuliah "${nama}" untuk program ${jenis_program.toUpperCase()} sudah ada`,
      );
    }
    return this.repo.save(
      this.repo.create({ nama, jenis_program, jumlah_pertemuan }),
    );
  }

  async update(
    id: number,
    nama: string,
    jenis_program: JenisProgramKelas,
    jumlah_pertemuan?: number | null,
  ): Promise<Kelas> {
    const m = await this.findOne(id);

    const existing = await this.repo.findOne({
      where: { nama, jenis_program, aktif: true },
    });
    if (existing && existing.id_kelas !== id) {
      throw new ConflictException(
        `Mata kuliah "${nama}" untuk program ${jenis_program.toUpperCase()} sudah ada`,
      );
    }

    m.nama = nama;
    m.jenis_program = jenis_program;
    if (jumlah_pertemuan !== undefined) m.jumlah_pertemuan = jumlah_pertemuan;
    return this.repo.save(m);
  }

  async softDelete(id: number): Promise<{ message: string }> {
    const m = await this.findOne(id);
    m.aktif = false;
    await this.repo.save(m);
    return { message: 'Mata kuliah berhasil dihapus' };
  }
}
