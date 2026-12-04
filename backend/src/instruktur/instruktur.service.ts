import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Instruktur } from './instruktur.entity';
import { InstrukturKelas } from './instruktur-kelas.entity';
import { InstrukturPendaftaran } from './instruktur-pendaftaran.entity';
import { Akun, Role } from '../akun/akun.entity';
import { Pendaftaran, JenisProgram, StatusPendaftaran } from '../pendaftaran/pendaftaran.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class InstrukturService {
  constructor(
    @InjectRepository(Instruktur)            private instrukturRepo: Repository<Instruktur>,
    @InjectRepository(InstrukturKelas)      private ikRepo: Repository<InstrukturKelas>,
    @InjectRepository(InstrukturPendaftaran) private ipRepo: Repository<InstrukturPendaftaran>,
    @InjectRepository(Akun)                  private akunRepo: Repository<Akun>,
    @InjectRepository(Pendaftaran)           private pendaftaranRepo: Repository<Pendaftaran>,
  ) {}

  async create(nama: string, no_hp: string, nik?: string): Promise<{
    instruktur:      Instruktur;
    username:        string;
    password_default: string;
  }> {
    if (nik) {
      const existingNik = await this.akunRepo.findOne({ where: { nik } });
      if (existingNik) {
        if (existingNik.status_aktif) {
          throw new ConflictException('NIK sudah terdaftar pada akun aktif');
        }
        const instrukturLama = await this.instrukturRepo.findOne({
          where: { akun: { id_akun: existingNik.id_akun } },
        });
        if (!instrukturLama) {
          throw new ConflictException('NIK sudah dipakai akun lain yang bukan instruktur');
        }

        const username         = `instruktur_${no_hp}`;
        const password_default = '123456';
        const password_hash    = await bcrypt.hash(password_default, 10);

        existingNik.nama         = nama;
        existingNik.no_hp        = no_hp;
        existingNik.username     = username;
        existingNik.password_hash = password_hash;
        existingNik.status_aktif  = true;
        await this.akunRepo.save(existingNik);

        instrukturLama.aktif = true;
        await this.instrukturRepo.save(instrukturLama);

        return { instruktur: instrukturLama, username, password_default };
      }
    }

    const existingHp = await this.akunRepo.findOne({ where: { no_hp } });
    if (existingHp && existingHp.status_aktif) {
      throw new ConflictException('No HP sudah terdaftar pada akun aktif');
    }

    const username         = `instruktur_${no_hp}`;
    const password_default = '123456';
    const password_hash    = await bcrypt.hash(password_default, 10);

    const akun = this.akunRepo.create({
      nama, no_hp, nik: nik || undefined,
      username, password_hash,
      role: Role.INSTRUKTUR,
      status_aktif: true,
    });
    const savedAkun = await this.akunRepo.save(akun) as Akun;

    const instruktur = this.instrukturRepo.create({ akun: savedAkun as any });
    const savedInstruktur = await this.instrukturRepo.save(instruktur) as Instruktur;

    return { instruktur: savedInstruktur, username, password_default };
  }

  findAll(): Promise<Instruktur[]> {
    return this.instrukturRepo.find({ relations: ['akun'] });
  }

  async findOne(id: number): Promise<Instruktur> {
    const i = await this.instrukturRepo.findOne({
      where: { id_instruktur: id }, relations: ['akun'],
    });
    if (!i) throw new NotFoundException('Instruktur tidak ditemukan');
    return i;
  }

  async findByAkunId(akun_id: number): Promise<Instruktur> {
    const i = await this.instrukturRepo.findOne({
      where: { akun: { id_akun: akun_id } }, relations: ['akun'],
    });
    if (!i) throw new NotFoundException('Instruktur tidak ditemukan');
    return i;
  }

  async nonaktifkan(id: number): Promise<{ message: string }> {
    const instruktur = await this.findOne(id);
    instruktur.aktif = false;
    instruktur.akun.status_aktif = false;
    await this.instrukturRepo.save(instruktur);
    await this.akunRepo.save(instruktur.akun);
    return { message: 'Instruktur berhasil dinonaktifkan' };
  }

  async uploadTTD(id: number, ttd_url: string): Promise<{ message: string }> {
    const instruktur = await this.findOne(id);
    instruktur.ttd_url = ttd_url;
    await this.instrukturRepo.save(instruktur);
    return { message: 'TTD berhasil diupdate' };
  }

  async assignKelas(instruktur_id: number, kelas_id: number, tanggal_mulai: string): Promise<InstrukturKelas> {
    const instrukturAda = await this.instrukturRepo.findOne({ where: { id_instruktur: instruktur_id } });
    if (!instrukturAda) throw new NotFoundException('Instruktur tidak ditemukan');

    const sudahAktif = await this.ikRepo.findOne({
      where: { instruktur: { id_instruktur: instruktur_id }, kelas: { id_kelas: kelas_id }, is_aktif: true },
    });
    if (sudahAktif) throw new ConflictException('Instruktur ini sudah aktif mengajar kelas tersebut');

    const sebelumnya = await this.ikRepo.findOne({
      where: { kelas: { id_kelas: kelas_id }, is_aktif: true },
      relations: ['instruktur', 'instruktur.akun'],
    });
    if (sebelumnya) {
      const namaLama = sebelumnya.instruktur?.akun?.nama;
      throw new ConflictException(`Kelas ini sudah diampu oleh ${namaLama}. Nonaktifkan instruktur tersebut terlebih dahulu.`);
    }

    const baru = this.ikRepo.create({
      instruktur  : { id_instruktur: instruktur_id } as any,
      kelas      : { id_kelas: kelas_id }         as any,
      tanggal_mulai,
      is_aktif    : true,
    });
    return this.ikRepo.save(baru);
  }

  async getInstrukturAktif(kelas_id: number): Promise<InstrukturKelas | null> {
    return this.ikRepo.findOne({
      where: { kelas: { id_kelas: kelas_id }, is_aktif: true },
      relations: ['instruktur', 'instruktur.akun'],
    });
  }

  async getHistoryKelas(kelas_id: number): Promise<InstrukturKelas[]> {
    return this.ikRepo.find({
      where: { kelas: { id_kelas: kelas_id } },
      order: { tanggal_mulai: 'DESC' },
      relations: ['instruktur', 'instruktur.akun'],
    });
  }

  async getKelasByInstruktur(instruktur_id: number): Promise<InstrukturKelas[]> {
    return this.ikRepo.find({
      where: { instruktur: { id_instruktur: instruktur_id }, is_aktif: true },
      relations: ['kelas'],
    });
  }

  async getKelasByAkunId(akun_id: number): Promise<InstrukturKelas[]> {
    const instruktur = await this.findByAkunId(akun_id);
    return this.ikRepo.find({
      where: { instruktur: { id_instruktur: instruktur.id_instruktur }, is_aktif: true },
      relations: ['kelas'],
    });
  }

  async updateInstruktur(id: number, data: { nama?: string; no_hp?: string; nik?: string }): Promise<Instruktur> {
    const ins = await this.findOne(id);
    if (data.nama)             ins.akun.nama  = data.nama;
    if (data.no_hp)            ins.akun.no_hp = data.no_hp;
    if (data.nik !== undefined) ins.akun.nik   = data.nik;
    await this.akunRepo.save(ins.akun);
    return this.findOne(id);
  }

  async getInstrukturAktifPrivat(pendaftaran_id: number): Promise<InstrukturPendaftaran | null> {
    return this.ipRepo.findOne({
      where: { pendaftaran: { id_pendaftaran: pendaftaran_id }, is_aktif: true },
      relations: ['instruktur', 'instruktur.akun'],
    });
  }

  async getHistoryInstrukturPrivat(pendaftaran_id: number): Promise<InstrukturPendaftaran[]> {
    return this.ipRepo.find({
      where: { pendaftaran: { id_pendaftaran: pendaftaran_id } },
      order: { tanggal_mulai: 'DESC' },
      relations: ['instruktur', 'instruktur.akun'],
    });
  }

  async getPesertaPrivatByAkunId(akun_id: number): Promise<InstrukturPendaftaran[]> {
    const instruktur = await this.findByAkunId(akun_id);
    return this.ipRepo.find({
      where: { instruktur: { id_instruktur: instruktur.id_instruktur }, is_aktif: true },
      relations: ['pendaftaran', 'pendaftaran.peserta', 'pendaftaran.peserta.akun'],
    });
  }

  async getPesertaPrivatByInstrukturId(instruktur_id: number): Promise<InstrukturPendaftaran[]> {
    return this.ipRepo.find({
      where: { instruktur: { id_instruktur: instruktur_id }, is_aktif: true },
      relations: ['pendaftaran', 'pendaftaran.peserta', 'pendaftaran.peserta.akun'],
    });
  }

  async getPesertaPPKT(akun_id: number): Promise<Pendaftaran[]> {
    const instruktur = await this.findByAkunId(akun_id);

    const kelasSaya = await this.ikRepo.find({
      where: { instruktur: { id_instruktur: instruktur.id_instruktur }, is_aktif: true },
      relations: ['kelas'],
    });

    const adaPPKT = kelasSaya.some((im) => im.kelas?.jenis_program === 'ppkt');
    if (!adaPPKT) return [];

    return this.pendaftaranRepo.find({
      where: { program: JenisProgram.PPKT, status: StatusPendaftaran.AKTIF },
      relations: ['peserta', 'peserta.akun'],
    });
  }
}