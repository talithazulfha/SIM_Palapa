import {
  Controller,
  Get,
  Patch,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { PesertaService } from './peserta.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../akun/akun.entity';
import { UpdateDokumenDto } from './dto/update-dokumen.dto';
import { UpdateBiodataDto } from './dto/update-biodata.dto';

const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.pdf'];

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('peserta')
export class PesertaController {
  constructor(private service: PesertaService) {}

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get()
  findAll(
    @Query('program') program?: string,
    @Query('status') status?: string,
  ) {
    if (program || status) {
      return this.service.findAllWithFilter(program, status);
    }
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(+id);
  }

  @Roles(Role.ADMIN, Role.PESERTA)
  @Patch(':id/dokumen')
  updateDokumen(@Param('id') id: string, @Body() dto: UpdateDokumenDto) {
    return this.service.updateDokumen(+id, dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/biodata')
  updateBiodata(@Param('id') id: string, @Body() dto: UpdateBiodataDto) {
    return this.service.updateBiodata(+id, dto);
  }

  @Roles(Role.ADMIN, Role.PESERTA)
  @Post(':id/upload/:jenis')
  @UseInterceptors(
    FileInterceptor('file', {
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
    }),
  )
  async uploadDokumen(
    @Param('id') id: string,
    @Param('jenis') jenis: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const allowed = ['ktp', 'kk', 'ijazah', 'pas_foto'];
    if (!allowed.includes(jenis))
      throw new BadRequestException('Jenis dokumen tidak valid');
    if (!file) throw new BadRequestException('File wajib diupload');

    const relativePath = `uploads/dokumen/${file.filename}`;

    const field = `${jenis}_url` as any;
    await this.service.updateDokumen(+id, { [field]: relativePath });

    return { url: relativePath, field };
  }
}
