import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Req, UseGuards,
  UseInterceptors, UploadedFile, BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { MateriService } from './materi.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../akun/akun.entity';
import { UploadMateriDto } from './dto/upload-materi.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('materi')
export class MateriController {
  constructor(private service: MateriService) {}

  @Roles(Role.INSTRUKTUR, Role.ADMIN)
  @Post()
  upload(@Body() dto: UploadMateriDto, @Req() req: any) {
    return this.service.upload(dto, req.user.userId, req.user.role);
  }

  @Roles(Role.INSTRUKTUR, Role.ADMIN)
  @Post('upload-file')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        const fs = require('fs');
        const dir = join(process.cwd(), 'uploads', 'materi');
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
      if (ext === '.pdf') cb(null, true);
      else cb(new BadRequestException('File harus berformat PDF'), false);
    },
    limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  }))
  async uploadFilePDF(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: any,
    @Req() req: any,
  ) {
    if (!file) throw new BadRequestException('File PDF wajib diupload');
    if (!body.kelas_id) throw new BadRequestException('kelas_id wajib diisi');
    if (!body.judul)     throw new BadRequestException('judul wajib diisi');

    const baseUrl  = process.env.APP_URL || 'http://localhost:5000';
    const file_url = `${baseUrl}/uploads/materi/${file.filename}`;

    const dto: UploadMateriDto = {
      kelas_id   : Number(body.kelas_id),
      judul       : body.judul,
      deskripsi   : body.deskripsi,
      file_url,
      pertemuan_ke: body.pertemuan_ke ? Number(body.pertemuan_ke) : undefined,
    };

    return this.service.upload(dto, req.user.userId, req.user.role);
  }

  @Roles(Role.INSTRUKTUR, Role.ADMIN)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<UploadMateriDto>) {
    return this.service.update(+id, dto);
  }

  @Roles(Role.INSTRUKTUR, Role.ADMIN)
  @Delete(':id')
  hapus(@Param('id') id: string) {
    return this.service.hapus(+id);
  }

  @Get('ppkt/kelas/:kelas_id')
  getMateriPPKT(@Param('kelas_id') id: string) {
    return this.service.getMateriPPKT(+id);
  }

  @Get('privat/:pendaftaran_id/kelas/:kelas_id')
  getMateriPrivat(
    @Param('pendaftaran_id') pid: string,
    @Param('kelas_id')      mid: string,
  ) {
    return this.service.getMateriPrivat(+pid, +mid);
  }

  @Get('kelas/:kelas_id')
  getAllByKelas(@Param('kelas_id') id: string, @Req() req: any) {
    return this.service.getAllByKelas(+id, req.user?.userId, req.user?.role);
  }
}