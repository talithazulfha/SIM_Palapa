import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Akun, Role } from './akun.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AkunService {
  constructor(
    @InjectRepository(Akun)
    private repo: Repository<Akun>,
  ) {}

  async findByUsername(username: string): Promise<Akun | null> {
    return this.repo.findOne({ where: { username } });
  }

  async findById(id: number): Promise<Akun> {
    const akun = await this.repo.findOne({ where: { id_akun: id } });
    if (!akun) throw new NotFoundException('Akun tidak ditemukan');
    return akun;
  }

  async findAll(): Promise<Omit<Akun, 'password_hash'>[]> {
    const list = await this.repo.find({ order: { created_at: 'DESC' } });
    return list.map(({ password_hash, ...rest }) => rest as any);
  }

  async getProfile(userId: number): Promise<any> {
    const akun = await this.repo.findOne({ 
      where: { id_akun: userId },
      relations: ['peserta', 'instruktur'], 
    });
    if (!akun) throw new NotFoundException('Akun tidak ditemukan');
    const { password_hash, ...rest } = akun;
    return rest;
  }

  async buatAkunPimpinan(nama: string, no_hp: string, nik: string): Promise<{ akun: Omit<Akun, 'password_hash'>; username: string; password_default: string }> {
    const existing = await this.repo.findOne({ where: [{ no_hp }, { nik }] });
    if (existing) throw new ConflictException('No HP atau NIK sudah terdaftar');

    const username         = `pimpinan_${no_hp}`;
    const password_default = '123456';
    const password_hash    = await bcrypt.hash(password_default, 10);

    const akun = this.repo.create({ nama, no_hp, nik: nik.trim(), username, password_hash, role: Role.PIMPINAN, status_aktif: true, wajib_ganti_password: true });
    const saved = await this.repo.save(akun);
    const { password_hash: _, ...rest } = saved;

    return { akun: rest as any, username, password_default };
  }

  async nonaktifkan(id: number): Promise<{ message: string }> {
    const akun = await this.findById(id);
    akun.status_aktif = false;
    await this.repo.save(akun);
    return { message: 'Akun berhasil dinonaktifkan' };
  }

  async aktifkan(id: number): Promise<{ message: string }> {
    const akun = await this.findById(id);
    akun.status_aktif = true;
    await this.repo.save(akun);
    return { message: 'Akun berhasil diaktifkan' };
  }

  async updateTTDPimpinan(akun_id: number, ttd_url: string): Promise<{ message: string; ttd_url: string }> {
    const akun = await this.findById(akun_id);
    if (akun.role !== Role.PIMPINAN) throw new NotFoundException('Akun bukan pimpinan');
    (akun as any).ttd_url = ttd_url;
    await this.repo.save(akun);
    return { message: 'TTD pimpinan berhasil diupdate', ttd_url };
  }

  async updateAkun(id: number, data: { nama?: string; no_hp?: string; nik?: string }): Promise<Omit<Akun, 'password_hash'>> {
    const akun = await this.findById(id);
    if (data.nama)  akun.nama  = data.nama;
    if (data.no_hp) akun.no_hp = data.no_hp;
    if (data.nik !== undefined) akun.nik = data.nik;
    const saved = await this.repo.save(akun);
    const { password_hash, ...rest } = saved;
    return rest as any;
  }

}