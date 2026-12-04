import {
  Injectable, NotFoundException, ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tarif } from './tarif.entity';
import { JenisPembayaran } from '../pembayaran/pembayaran.entity';
import { JenisProgram } from '../pendaftaran/pendaftaran.entity';
import { CreateTarifDto, UpdateTarifDto } from './dto/tarif.dto';

@Injectable()
export class TarifService {
  constructor(
    @InjectRepository(Tarif) private tarifRepo: Repository<Tarif>,
  ) {}

  async findAll(): Promise<Tarif[]> {
    return this.tarifRepo.find({ order: { program: 'ASC', jenis: 'ASC' } });
  }

  async findOne(id: number): Promise<Tarif> {
    const tarif = await this.tarifRepo.findOne({ where: { id_tarif: id } });
    if (!tarif) throw new NotFoundException('Tarif tidak ditemukan');
    return tarif;
  }

  async getNominal(
    program: JenisProgram,
    jenis: JenisPembayaran,
  ): Promise<number | null> {
    const tarif = await this.tarifRepo.findOne({
      where: { program, jenis, aktif: true },
    });
    return tarif ? tarif.nominal : null;
  }

  async create(dto: CreateTarifDto): Promise<Tarif> {
    const existing = await this.tarifRepo.findOne({
      where: { program: dto.program, jenis: dto.jenis },
    });
    if (existing) {
      throw new ConflictException(
        `Tarif untuk program ${dto.program} jenis ${dto.jenis} sudah ada.`,
      );
    }

    const tarif = this.tarifRepo.create({
      program    : dto.program,
      jenis      : dto.jenis,
      nominal    : dto.nominal,
      keterangan : dto.keterangan,
      aktif      : true,
    });
    return this.tarifRepo.save(tarif);
  }

  async update(id: number, dto: UpdateTarifDto): Promise<Tarif> {
    const tarif = await this.findOne(id);
    if (dto.nominal    !== undefined) tarif.nominal    = dto.nominal;
    if (dto.keterangan !== undefined) tarif.keterangan = dto.keterangan;
    if (dto.aktif      !== undefined) tarif.aktif      = dto.aktif;
    return this.tarifRepo.save(tarif);
  }

  async remove(id: number): Promise<{ message: string }> {
    const tarif = await this.findOne(id);
    await this.tarifRepo.remove(tarif);
    return { message: 'Tarif berhasil dihapus' };
  }
}
