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
import { RemedialService } from './remedial.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../akun/akun.entity';
import { InstrukturService } from '../instruktur/instruktur.service';
import { TugaskanRemedialDto, InputAbsensiRemedialDto } from './dto/remedial.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('absensi/remedial')
export class RemedialController {
  constructor(
    private service: RemedialService,
    private instrukturService: InstrukturService,
  ) {}

  @Roles(Role.ADMIN)
  @Post()
  tugaskan(@Body() dto: TugaskanRemedialDto) {
    return this.service.adminTugaskan(dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/nonaktifkan')
  nonaktifkan(@Param('id') id: string) {
    return this.service.adminNonaktifkan(+id);
  }

  @Roles(Role.ADMIN)
  @Get()
  listSemua() {
    return this.service.listSemua();
  }

  @Roles(Role.ADMIN)
  @Get('kurang-pertemuan')
  pesertaKurangPertemuan() {
    return this.service.pesertaKurangPertemuan();
  }

  @Roles(Role.INSTRUKTUR)
  @Get('saya')
  async listSaya(@Req() req: any) {
    const instruktur = await this.instrukturService.findByAkunId(req.user.userId);
    return this.service.listUntukInstruktur(instruktur.id_instruktur);
  }

  @Roles(Role.INSTRUKTUR)
  @Post(':pendaftaran_id/input-absensi')
  async inputAbsensi(
    @Param('pendaftaran_id') pendaftaran_id: string,
    @Body() dto: InputAbsensiRemedialDto,
    @Req() req: any,
  ) {
    const instruktur = await this.instrukturService.findByAkunId(req.user.userId);
    return this.service.instrukturInputAbsensi(
      instruktur.id_instruktur,
      +pendaftaran_id,
      dto,
    );
  }
}