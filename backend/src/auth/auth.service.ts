import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Akun, Role } from '../akun/akun.entity';
import { Peserta } from '../peserta/peserta.entity';
import { Instruktur } from '../instruktur/instruktur.entity';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    @InjectRepository(Akun) private akunRepo: Repository<Akun>,
    @InjectRepository(Peserta) private pesertaRepo: Repository<Peserta>,
    @InjectRepository(Instruktur)
    private instrukturRepo: Repository<Instruktur>,
  ) {}

  async login(
    username: string,
    password: string,
  ): Promise<{
    access_token: string;
    role: string;
    nama: string;
    id_akun: number;
    peserta_id?: number;
    instruktur_id?: number;
    wajib_ganti_password: boolean;
  }> {
    const akun = await this.akunRepo.findOne({
      where: { username },
      relations: ['peserta', 'instruktur'],
    });
    if (!akun) throw new UnauthorizedException('Username atau password salah');
    if (!akun.status_aktif) throw new UnauthorizedException('Akun tidak aktif');

    const valid = await bcrypt.compare(password, akun.password_hash);
    if (!valid) throw new UnauthorizedException('Username atau password salah');

    const payload = {
      sub: akun.id_akun,
      username: akun.username,
      role: akun.role,
    };
    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      role: akun.role,
      nama: akun.nama,
      id_akun: akun.id_akun,
      peserta_id: akun.peserta?.id_peserta,
      instruktur_id: akun.instruktur?.id_instruktur,
      wajib_ganti_password: akun.wajib_ganti_password,
    };
  }

  async changePassword(
    userId: number,
    old_password: string,
    new_password: string,
  ): Promise<{ message: string }> {
    const akun = await this.akunRepo.findOne({ where: { id_akun: userId } });
    if (!akun) throw new NotFoundException('Akun tidak ditemukan');

    const valid = await bcrypt.compare(old_password, akun.password_hash);
    if (!valid) throw new BadRequestException('Password lama salah');

    akun.password_hash = await bcrypt.hash(new_password, 10);
    akun.wajib_ganti_password = false;
    await this.akunRepo.save(akun);
    return { message: 'Password berhasil diubah' };
  }
}
