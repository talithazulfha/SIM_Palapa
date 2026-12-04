import { Controller, Get, Post, Param, Query, UseGuards } from '@nestjs/common';
import { SertifikatService } from './sertifikat.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../akun/akun.entity';
import { Public } from '../auth/public.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('sertifikat')
export class SertifikatController {
  constructor(private service: SertifikatService) {}

  @Public()
  @Get('verify')
  verify(@Query('nomor') nomor: string) {
    return this.service.verify(nomor);
  }

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get()
  findAll(@Query('nama') nama?: string) {
    return this.service.findAllGenerated(nama);
  }

  @Get(':pendaftaran_id/cek-syarat')
  cekSyarat(@Param('pendaftaran_id') id: string) {
    return this.service.cekSyarat(+id);
  }

  @Get(':pendaftaran_id/data')
  getSertifikat(@Param('pendaftaran_id') id: string) {
    return this.service.getSertifikat(+id);
  }

  @Roles(Role.ADMIN)
  @Post(':pendaftaran_id/generate')
  generate(@Param('pendaftaran_id') id: string) {
    return this.service.generateSertifikat(+id);
  }

  @Roles(Role.ADMIN)
  @Post('ppkt/generate-batch')
  generateBatch() {
    return this.service.generateBatchPPKT();
  }
}
