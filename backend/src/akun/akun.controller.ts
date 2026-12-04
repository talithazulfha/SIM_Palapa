import {
  Controller, Get, Post, Patch, Delete, Body, Param, Req,
  UseGuards, UseInterceptors, UploadedFile, BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { AkunService } from './akun.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from './akun.entity';
import { CreatePimpinanAkunDto } from './dto/create-pimpinan.dto';
import { UpdateAkunDto } from './dto/update-akun.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('akun')
export class AkunController {
  constructor(private service: AkunService) {}

  @Get('profile')
  getProfile(@Req() req: any) {
    return this.service.getProfile(req.user.userId);
  }

  @Roles(Role.ADMIN)
  @Get()
  findAll() { return this.service.findAll(); }

  @Roles(Role.ADMIN)
  @Post('pimpinan')
  buatPimpinan(@Body() dto: CreatePimpinanAkunDto) {
    return this.service.buatAkunPimpinan(dto.nama, dto.no_hp, dto.nik);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  updateAkun(@Param('id') id: string, @Body() dto: UpdateAkunDto) {
    return this.service.updateAkun(+id, dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/nonaktif')
  nonaktif(@Param('id') id: string) { return this.service.nonaktifkan(+id); }

  @Roles(Role.ADMIN)
  @Patch(':id/aktif')
  aktif(@Param('id') id: string) { return this.service.aktifkan(+id); }

  
  @Roles(Role.PIMPINAN)
  @Post('pimpinan/upload-ttd')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        const fs = require('fs');
        const dir = join(process.cwd(), 'uploads', 'ttd-pimpinan');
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
  async uploadTTDPimpinan(@Req() req: any, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('File wajib diupload');
    const baseUrl = process.env.APP_URL || 'http://localhost:3000';
    const url = `${baseUrl}/uploads/ttd-pimpinan/${file.filename}`;
    return this.service.updateTTDPimpinan(req.user.userId, url);
  }
}