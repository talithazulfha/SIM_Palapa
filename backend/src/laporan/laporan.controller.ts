import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { LaporanService } from './laporan.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../akun/akun.entity';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('laporan')
export class LaporanController {
  constructor(private service: LaporanService) {}

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get('summary')
  summary() { return this.service.summary(); }

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get('pendaftaran-per-bulan')
  pendaftaranPerBulan() { return this.service.pendaftaranPerBulan(); }

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get('pendapatan-per-bulan')
  pendapatanPerBulan() { return this.service.pendapatanPerBulan(); }

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get('realtime')
  realtime() { return this.service.realtimeStats(); }

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get('export/pendaftaran')
  exportPendaftaran(
    @Query('program') program?: string,
    @Query('status')  status?: string,
  ) {
    return this.service.exportPendaftaran(program, status);
  }

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get('export/keuangan')
  exportKeuangan(
    @Query('bulan_dari')    bulan_dari?: string,
    @Query('bulan_sampai')  bulan_sampai?: string,
  ) {
    return this.service.exportKeuangan(bulan_dari, bulan_sampai);
  }

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get('export/sdm')
  exportSDM() {
    return this.service.exportSDM();
  }
  
  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get('pendaftaran-per-tahun')
  pendaftaranPerTahun() { return this.service.pendaftaranPerTahun(); }

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get('alumni-per-tahun')
  alumniPerTahun() { return this.service.alumniPerTahun(); }

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get('pendapatan-per-tahun')
  pendapatanPerTahun() { return this.service.pendapatanPerTahun(); }

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get('instruktur-privat-aktif')
  instrukturPrivatAktif() { return this.service.instrukturPrivatAktif(); }
}