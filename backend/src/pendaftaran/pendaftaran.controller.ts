import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, UseInterceptors, UploadedFiles, BadRequestException, Req } from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { PendaftaranService } from './pendaftaran.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Public } from '../auth/public.decorator';
import { Role } from '../akun/akun.entity';
import { JenisProgram, StatusPendaftaran } from './pendaftaran.entity';
import { DaftarPesertaDto } from './dto/daftar-peserta.dto';

const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.pdf'];
const BERKAS_FIELDS = ['ktp', 'kk', 'ijazah', 'pas_foto'];

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('pendaftaran')
export class PendaftaranController {
  constructor(private service: PendaftaranService) {}

  @Public()
  @Post('publik')
  @UseInterceptors(
    FileFieldsInterceptor(
      BERKAS_FIELDS.map((name) => ({ name, maxCount: 1 })),
      {
        storage: diskStorage({
          destination: (req, _file, cb) => {
            const fs = require('fs');
            const dir = join(process.cwd(), 'uploads', 'dokumen');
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
          if (ALLOWED_EXT.includes(ext)) cb(null, true);
          else
            cb(
              new BadRequestException('File harus jpg, jpeg, png, atau pdf'),
              false,
            );
        },
        limits: { fileSize: 5 * 1024 * 1024 },
      },
    ),
  )
  daftarMandiri(
    @Body() dto: DaftarPesertaDto,
    @UploadedFiles()
    files?: {
      ktp?: Express.Multer.File[];
      kk?: Express.Multer.File[];
      ijazah?: Express.Multer.File[];
      pas_foto?: Express.Multer.File[];
    },
  ) {
    const berkas = {
      ktp_url: files?.ktp?.[0] ? `uploads/dokumen/${files.ktp[0].filename}` : undefined,
      kk_url: files?.kk?.[0] ? `uploads/dokumen/${files.kk[0].filename}` : undefined,
      ijazah_url: files?.ijazah?.[0] ? `uploads/dokumen/${files.ijazah[0].filename}` : undefined,
      pas_foto_url: files?.pas_foto?.[0] ? `uploads/dokumen/${files.pas_foto[0].filename}` : undefined,
    };
    return this.service.daftarPesertaBaru(dto, berkas);
  }

  // Peserta lama (sudah login) tambah program baru, tanpa isi form / upload ulang
  @Roles(Role.PESERTA)
  @Post('program-baru')
  daftarProgramBaru(@Body('program') program: JenisProgram, @Req() req: any) {
    return this.service.daftarProgramBaru(req.user.userId, program);
  }

  @Public()
  @Get('cek-status/:token')
  cekStatus(@Param('token') token: string) {
    return this.service.findByToken(token);
  }

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get()
  findAll(
    @Query('program') program?: JenisProgram,
    @Query('status')  status?:  StatusPendaftaran,
  ) {
    return this.service.findAll(program, status);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(+id);
  }

  @Get('peserta/:peserta_id')
  findByPeserta(@Param('peserta_id') id: string) {
    return this.service.findByPeserta(+id);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  updateDataPeserta(
    @Param('id') id: string,
    @Body() data: { nama?: string; no_hp?: string; nik?: string },
  ) {
    return this.service.updateDataPeserta(+id, data);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/ubah-program')
  ubahProgram(
    @Param('id') id: string,
    @Body() data: { program: JenisProgram },
  ) {
    return this.service.ubahProgram(+id, data.program);
  }
}