import {
  Controller, Get, Post, Patch, Body, Param, Req,
  UseGuards, UseInterceptors, UploadedFile, BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { InstrukturService } from './instruktur.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../akun/akun.entity';
import { CreateInstrukturDto } from './dto/create-instruktur.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('instruktur')
export class InstrukturController {
  constructor(private service: InstrukturService) {}

  @Roles(Role.ADMIN)
  @Post()
  create(@Body() dto: CreateInstrukturDto) {
    return this.service.create(dto.nama, dto.no_hp, dto.nik);
  }

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get()
  findAll() { return this.service.findAll(); }

  @Roles(Role.INSTRUKTUR)
  @Get('kelas-saya')
  getKelasSaya(@Req() req: any) {
    return this.service.getKelasByAkunId(req.user.userId);
  }

  @Roles(Role.INSTRUKTUR)
  @Get('peserta-privat-saya')
  getPesertaPrivatSaya(@Req() req: any) {
    return this.service.getPesertaPrivatByAkunId(req.user.userId);
  }

  @Roles(Role.INSTRUKTUR)
  @Get('peserta-ppkt')
  getPesertaPPKT(@Req() req: any) {
    return this.service.getPesertaPPKT(req.user.userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.service.findOne(+id); }

  @Roles(Role.ADMIN)
  @Patch(':id')
  updateInstruktur(@Param('id') id: string, @Body() dto: { nama?: string; no_hp?: string; nik?: string }) {
    return this.service.updateInstruktur(+id, dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/nonaktif')
  nonaktif(@Param('id') id: string) { return this.service.nonaktifkan(+id); }

  @Roles(Role.INSTRUKTUR, Role.ADMIN)
  @Post(':id/upload-ttd')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        const fs = require('fs');
        const dir = join(process.cwd(), 'uploads', 'ttd');
        fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
      },
      filename: (_req, file, cb) => {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, unique + extname(file.originalname));
      },
    }),
    fileFilter: (_req, file, cb) => {
      const ext = extname(file.originalname).toLowerCase();
      ['.jpg', '.jpeg', '.png'].includes(ext) ? cb(null, true) : cb(new BadRequestException('File harus jpg/png'), false);
    },
    limits: { fileSize: 2 * 1024 * 1024 },
  }))
  async uploadTTDFile(@Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('File wajib diupload');
    const baseUrl = process.env.APP_URL || 'http://localhost:5000';
    const url = `${baseUrl}/uploads/ttd/${file.filename}`;
    return this.service.uploadTTD(+id, url);
  }

  @Roles(Role.ADMIN)
  @Post('assign-kelas')
  assignKelas(@Body() dto: { instruktur_id: number; kelas_id: number; tanggal_mulai: string }) {
    return this.service.assignKelas(dto.instruktur_id, dto.kelas_id, dto.tanggal_mulai);
  }

  @Get('privat/:pendaftaran_id/instruktur-aktif')
  getInstrukturAktifPrivat(@Param('pendaftaran_id') id: string) {
    return this.service.getInstrukturAktifPrivat(+id);
  }

  @Get('privat/:pendaftaran_id/history')
  getHistoryInstrukturPrivat(@Param('pendaftaran_id') id: string) {
    return this.service.getHistoryInstrukturPrivat(+id);
  }

  @Get(':id/peserta-privat')
  getPesertaPrivat(@Param('id') id: string) {
    return this.service.getPesertaPrivatByInstrukturId(+id);
  }

  @Get('kelas/:kelas_id/aktif')
  getAktif(@Param('kelas_id') id: string) { return this.service.getInstrukturAktif(+id); }

  @Get('kelas/:kelas_id/history')
  getHistory(@Param('kelas_id') id: string) { return this.service.getHistoryKelas(+id); }

  @Roles(Role.INSTRUKTUR, Role.ADMIN)
  @Get(':id/kelas-diampu')
  getKelasDiampu(@Param('id') id: string) { return this.service.getKelasByInstruktur(+id); }
}