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
} from '@nestjs/common';
import { KelasService } from './kelas.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../akun/akun.entity';
import { JenisProgramKelas } from './kelas.entity';
import { CreateKelasDto } from './dto/create-kelas.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('kelas')
export class KelasController {
  constructor(private service: KelasService) {}

  @Get()
  findAll(
    @Query('program') program?: JenisProgramKelas,
    @Query('all') all?: string,
  ) {
    if (all === 'true') return this.service.findAllIncludeNonaktif();
    if (program) return this.service.findByProgram(program);
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(+id);
  }

  @Roles(Role.ADMIN)
  @Post()
  create(
    @Body()
    dto: {
      nama: string;
      jenis_program: JenisProgramKelas;
      jumlah_pertemuan?: number;
    },
  ) {
    return this.service.create(
      dto.nama,
      dto.jenis_program,
      dto.jumlah_pertemuan,
    );
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body()
    dto: {
      nama: string;
      jenis_program: JenisProgramKelas;
      jumlah_pertemuan?: number;
    },
  ) {
    return this.service.update(
      +id,
      dto.nama,
      dto.jenis_program,
      dto.jumlah_pertemuan,
    );
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.softDelete(+id);
  }
}
