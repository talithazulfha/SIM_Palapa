import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Peserta } from './peserta.entity';
import {
  Pendaftaran,
  JenisProgram,
  StatusPendaftaran,
} from '../pendaftaran/pendaftaran.entity';

@Injectable()
export class PesertaService {
  constructor(
    @InjectRepository(Peserta)
    private pesertaRepository: Repository<Peserta>,
    @InjectRepository(Pendaftaran)
    private pendaftaranRepository: Repository<Pendaftaran>,
  ) {}

  async findAll() {
    return this.pesertaRepository.find({ relations: ['akun'] });
  }

  async findAllWithFilter(program?: string, status?: string) {
    const pesertaList = await this.pesertaRepository.find({
      relations: ['akun'],
    });

    if (!program && !status) return pesertaList;

    const pendaftaranList = await this.pendaftaranRepository.find({
      relations: ['peserta'],
    });

    const pendaftaranMap = new Map<number, any[]>();
    for (const p of pendaftaranList) {
      const mhsId = p.peserta?.id_peserta;
      if (!mhsId) continue;
      if (!pendaftaranMap.has(mhsId)) pendaftaranMap.set(mhsId, []);
      pendaftaranMap.get(mhsId)!.push(p);
    }

    return pesertaList.filter((mhs: Peserta) => {
      const pendaftaranMhs = pendaftaranMap.get(mhs.id_peserta) || [];
      if (pendaftaranMhs.length === 0) return false;

      return pendaftaranMhs.some((p) => {
        const matchProgram = !program || p.program === program;
        const matchStatus = !status || p.status === status;
        return matchProgram && matchStatus;
      });
    });
  }

  async findOne(id: number) {
    const mhs = await this.pesertaRepository.findOne({
      where: { id_peserta: id },
      relations: ['akun'],
    });
    if (!mhs) throw new NotFoundException('Peserta tidak ditemukan');
    return mhs;
  }

  async updateDokumen(
    id: number,
    dto: {
      ktp_url?: string;
      kk_url?: string;
      ijazah_url?: string;
      pas_foto_url?: string;
    },
  ) {
    const mhs = await this.findOne(id);
    if (dto.ktp_url !== undefined) mhs.ktp_url = dto.ktp_url;
    if (dto.kk_url !== undefined) mhs.kk_url = dto.kk_url;
    if (dto.ijazah_url !== undefined) mhs.ijazah_url = dto.ijazah_url;
    if (dto.pas_foto_url !== undefined) mhs.pas_foto_url = dto.pas_foto_url;
    return this.pesertaRepository.save(mhs);
  }

  async updateBiodata(id: number, dto: {
    tempat_lahir?: string; tanggal_lahir?: string; jenis_kelamin?: 'L' | 'P';
    asal_sekolah?: string; alamat?: string; nama_ayah?: string; nama_ibu?: string;
  }) {
    const mhs = await this.findOne(id);
    Object.assign(mhs, dto);
    return this.pesertaRepository.save(mhs);
  }
}
