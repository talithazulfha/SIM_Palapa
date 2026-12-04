import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { PertemuanService } from './pertemuan.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../akun/akun.entity';
import {
  BuatPertemuanPPKTDto,
  BuatPertemuanPrivatDto,
} from './dto/buat-pertemuan.dto';
import { UpdateAbsensiPPKTDto } from '../absensi/dto/update-absensi.dto';
import { InstrukturService } from '../instruktur/instruktur.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('pertemuan')
export class PertemuanController {
  constructor(
    private service: PertemuanService,
    private instrukturService: InstrukturService,
  ) {}

  @Roles(Role.INSTRUKTUR, Role.ADMIN)
  @Post('ppkt')
  async buatPPKT(@Body() dto: BuatPertemuanPPKTDto, @Req() req: any) {
    if (req.user.role === Role.INSTRUKTUR) {
      const instruktur = await this.instrukturService.findByAkunId(
        req.user.userId,
      );
      dto.instruktur_id = instruktur.id_instruktur;
    }
    return this.service.buatPertemuanPPKT(dto);
  }

  @Roles(Role.INSTRUKTUR, Role.ADMIN)
  @Patch(':id/absensi')
  updateAbsensi(@Param('id') id: string, @Body() dto: UpdateAbsensiPPKTDto) {
    return this.service.updateAbsensiPPKT(+id, dto.updates);
  }

  @Get(':id/absensi')
  getAbsensi(@Param('id') id: string) {
    return this.service.getAbsensiPertemuan(+id);
  }

  @Get('ppkt/kelas/:kelas_id')
  getPertemuanPPKT(@Param('kelas_id') id: string) {
    return this.service.getPertemuanPPKT(+id);
  }

  @Roles(Role.INSTRUKTUR, Role.ADMIN)
  @Post('privat')
  async buatPrivat(@Body() dto: BuatPertemuanPrivatDto, @Req() req: any) {
    if (req.user.role === Role.INSTRUKTUR) {
      const instruktur = await this.instrukturService.findByAkunId(
        req.user.userId,
      );
      dto.instruktur_id = instruktur.id_instruktur;
    }
    return this.service.buatPertemuanPrivat(dto);
  }

  @Get('privat/:pendaftaran_id')
  getPertemuanPrivat(@Param('pendaftaran_id') id: string) {
    return this.service.getPertemuanPrivat(+id);
  }

  @Get('privat/:pendaftaran_id/sisa')
  getSisa(@Param('pendaftaran_id') id: string) {
    return this.service.getSisaPertemuanPrivat(+id);
  }
}
