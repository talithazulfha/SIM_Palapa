import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { JadwalService } from './jadwal.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../akun/akun.entity';
import { InstrukturService } from '../instruktur/instruktur.service';
import {
  BuatJadwalInstrukturDto,
  UpdateJadwalInstrukturDto,
  TambahKuotaDto,
  PilihJadwalPrivatDto,
  BuatJadwalPPKTDto,
  UpdateJadwalPPKTDto,
} from './dto/jadwal.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('jadwal')
export class JadwalController {
  constructor(
    private service: JadwalService,
    private instrukturService: InstrukturService,
  ) {}

  // --- Instruktur mengatur ketersediaan sendiri ---

  @Roles(Role.INSTRUKTUR)
  @Post('instruktur')
  async tambahJadwal(@Body() dto: BuatJadwalInstrukturDto, @Req() req: any) {
    const instruktur = await this.instrukturService.findByAkunId(req.user.userId);
    return this.service.instrukturTambahJadwal(instruktur.id_instruktur, dto);
  }

  @Roles(Role.INSTRUKTUR)
  @Get('instruktur/saya')
  async jadwalSaya(@Req() req: any) {
    const instruktur = await this.instrukturService.findByAkunId(req.user.userId);
    return this.service.listJadwalInstruktur(instruktur.id_instruktur);
  }

  @Roles(Role.INSTRUKTUR)
  @Patch('instruktur/:id')
  async updateJadwal(
    @Param('id') id: string,
    @Body() dto: UpdateJadwalInstrukturDto,
    @Req() req: any,
  ) {
    const instruktur = await this.instrukturService.findByAkunId(req.user.userId);
    return this.service.instrukturUpdateJadwal(instruktur.id_instruktur, +id, dto);
  }

  @Get('instruktur/:instruktur_id/list')
  async jadwalMilikInstruktur(@Param('instruktur_id') id: string) {
    return this.service.listJadwalInstruktur(+id);
  }

  // --- Admin menambah kuota jadwal instruktur tertentu ---

  @Roles(Role.ADMIN)
  @Patch('instruktur/:id/kuota')
  tambahKuota(@Param('id') id: string, @Body() dto: TambahKuotaDto) {
    return this.service.adminTambahKuota(+id, dto.tambahan);
  }

  // --- Peserta Privat memilih jadwal ---

  @Get('privat/tersedia')
  jadwalTersedia() {
    return this.service.listJadwalTersedia();
  }

  @Roles(Role.PESERTA, Role.ADMIN)
  @Post('privat/pilih')
  pilihJadwal(@Body() dto: PilihJadwalPrivatDto) {
    return this.service.pesertaPilihJadwal(dto);
  }

  @Get('privat/:pendaftaran_id')
  bookingAktif(@Param('pendaftaran_id') id: string) {
    return this.service.getBookingAktif(+id);
  }

  @Get('privat/:pendaftaran_id/list')
  bookingAktifList(@Param('pendaftaran_id') id: string) {
    return this.service.getBookingAktifList(+id);
  }

  @Roles(Role.PESERTA, Role.ADMIN)
  @Patch('privat/:pendaftaran_id/batal')
  batalkanJadwal(
    @Param('pendaftaran_id') id: string,
    @Query('jadwal_id') jadwal_id?: string,
  ) {
    return this.service.batalkanBooking(+id, jadwal_id ? +jadwal_id : undefined);
  }

  // --- Jadwal PPKT (Admin) ---

  @Roles(Role.ADMIN)
  @Post('ppkt')
  buatJadwalPPKT(@Body() dto: BuatJadwalPPKTDto) {
    return this.service.adminBuatJadwalPPKT(dto);
  }

  @Roles(Role.ADMIN)
  @Patch('ppkt/:id')
  updateJadwalPPKT(@Param('id') id: string, @Body() dto: UpdateJadwalPPKTDto) {
    return this.service.adminUpdateJadwalPPKT(+id, dto);
  }

  @Get('ppkt')
  listJadwalPPKT(@Query('kelas_id') kelas_id?: string) {
    return this.service.listJadwalPPKT(kelas_id ? +kelas_id : undefined);
  }
}