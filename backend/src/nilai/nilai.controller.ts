import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NilaiService } from './nilai.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../akun/akun.entity';
import { JenisProgram } from '../pendaftaran/pendaftaran.entity';
import {
  TambahKomponenDto,
  UpdateKomponenDto,
  SimpanNilaiBulkDto,
  BukaEditNilaiDto,
  FinalisasiNilaiDto,
  BuatPeriodePenilaianDto,
} from './dto/nilai.dto';
import { Instruktur } from '../instruktur/instruktur.entity';
import { InstrukturKelas } from '../instruktur/instruktur-kelas.entity';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('nilai')
export class NilaiController {
  constructor(
    private service: NilaiService,
    @InjectRepository(Instruktur)
    private instrukturRepo: Repository<Instruktur>,
    @InjectRepository(InstrukturKelas)
    private instrukturKelasRepo: Repository<InstrukturKelas>,
  ) {}

  private async getInstrukturFromReq(req: any): Promise<Instruktur | null> {
    return this.instrukturRepo.findOne({
      where: { akun: { id_akun: req.user.userId } },
    });
  }

  @Roles(Role.ADMIN)
  @Post('komponen')
  async tambahKomponen(@Body() dto: TambahKomponenDto) {
    return this.service.tambahKomponen(dto);
  }

  @Roles(Role.ADMIN)
  @Patch('komponen/:id')
  async updateKomponen(
    @Param('id') id: string,
    @Body() dto: UpdateKomponenDto,
  ) {
    return this.service.updateKomponen(+id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete('komponen/:id')
  async hapusKomponen(@Param('id') id: string) {
    return this.service.hapusKomponen(+id);
  }

  @Get('komponen/kelas/:kelas_id')
  getKomponen(
    @Param('kelas_id') id: string,
    @Query('program') program: JenisProgram,
  ) {
    return this.service.getKomponenByKelas(+id, program);
  }

  // --- Periode penilaian PPKT: cuma admin yang bisa bikin/buka/tutup.
  // Diletakkan di atas route ':pendaftaran_id' biar gak ketabrak routing.
  @Roles(Role.ADMIN)
  @Post('periode')
  async buatPeriode(@Body() dto: BuatPeriodePenilaianDto) {
    return this.service.buatPeriodePenilaian(dto);
  }

  @Roles(Role.ADMIN, Role.INSTRUKTUR)
  @Get('periode')
  async listPeriode() {
    return this.service.listPeriodePenilaian();
  }

  @Roles(Role.ADMIN)
  @Patch('periode/:id/buka')
  async bukaPeriode(@Param('id') id: string) {
    return this.service.bukaPeriodePenilaian(+id);
  }

  @Roles(Role.ADMIN)
  @Patch('periode/:id/tutup')
  async tutupPeriode(@Param('id') id: string) {
    return this.service.tutupPeriodePenilaian(+id);
  }

  @Roles(Role.INSTRUKTUR)
  @Post('bulk')
  async simpanBulk(@Body() dto: SimpanNilaiBulkDto, @Req() req: any) {
    const instruktur = await this.getInstrukturFromReq(req);
    if (!instruktur) {
      throw new ForbiddenException('Akun ini tidak terhubung ke data instruktur.');
    }
    // Pastikan instruktur hanya boleh input nilai untuk komponen dari kelas/peserta yang benar-benar dia ampu.
    for (const item of dto.items) {
      await this.service.assertKomponenMilikInstruktur(
        item.komponen_id,
        instruktur.id_instruktur,
        this.instrukturKelasRepo,
        dto.pendaftaran_id,
      );
    }
    return this.service.simpanNilaiBulk(dto, instruktur.id_instruktur);
  }

  // Buka kembali nilai yang sudah di-OK-kan admin supaya instruktur bisa
  // revisi. Sekarang HANYA admin yang boleh, bukan instruktur sendiri.
  @Roles(Role.ADMIN)
  @Post('buka-edit')
  async bukaEdit(@Body() dto: BukaEditNilaiDto) {
    return this.service.bukaEditNilai(dto.pendaftaran_id, dto.kelas_id);
  }

  // Admin klik "OK" -> kunci semua nilai peserta di kelas ini sekaligus.
  // Setelah ini instruktur gak bisa ubah lagi, dan sertifikat siap digenerate.
  @Roles(Role.ADMIN)
  @Post('finalisasi')
  async finalisasi(@Body() dto: FinalisasiNilaiDto) {
    return this.service.finalisasiNilai(dto.pendaftaran_id, dto.kelas_id);
  }

  @Get(':pendaftaran_id')
  getNilai(@Param('pendaftaran_id') id: string) {
    return this.service.getNilaiPeserta(+id);
  }

  @Get(':pendaftaran_id/final')
  getNilaiFinal(@Param('pendaftaran_id') id: string) {
    return this.service.getNilaiFinalPerKelas(+id);
  }
}
