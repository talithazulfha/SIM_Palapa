import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import { PeriodeService } from './periode.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Public } from '../auth/public.decorator';
import { Role } from '../akun/akun.entity';
import { JenisProgram } from '../pendaftaran/pendaftaran.entity';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('periode')
export class PeriodeController {
  constructor(private service: PeriodeService) {}

  @Public()
  @Get('aktif')
  getAktif(@Query('program') program: JenisProgram) {
    return this.service.findAktif(program || JenisProgram.PPKT);
  }

  @Roles(Role.ADMIN, Role.PIMPINAN)
  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Roles(Role.ADMIN)
  @Post()
  create(@Body() data: any) {
    return this.service.create(data);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  update(@Param('id') id: string, @Body() data: any) {
    return this.service.update(+id, data);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.service.remove(+id);
    return { success: true, message: 'Periode berhasil dihapus' };
  }
}
