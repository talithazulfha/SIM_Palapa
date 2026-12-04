import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Req,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { PembayaranService } from './pembayaran.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Public } from '../auth/public.decorator';
import { Role } from '../akun/akun.entity';
import { InputPembayaranDto } from './dto/input-pembayaran.dto';
import { JenisPembayaran } from './pembayaran.entity';
import { MidtransService } from './midtrans.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('pembayaran')
export class PembayaranController {
  constructor(private service: PembayaranService) {}

  @Roles(Role.ADMIN)
  @Post()
  input(@Body() dto: InputPembayaranDto) {
    return this.service.inputPembayaran(dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/approve')
  async approve(@Param('id') id: string) {
    const idNum = +id;
    if (isNaN(idNum) || idNum <= 0)
      throw new BadRequestException('ID tidak valid');
    const result = await this.service.approvePembayaran(idNum);
    return {
      ...result.pembayaran,
      nomor_kwitansi: result.nomor_kwitansi,
      aktivasi: result.aktivasi,
    };
  }

  @Roles(Role.ADMIN)
  @Patch(':id/tolak')
  tolak(@Param('id') id: string, @Body('catatan') catatan: string) {
    const idNum = +id;
    if (isNaN(idNum) || idNum <= 0)
      throw new BadRequestException('ID tidak valid');
    return this.service.tolakPembayaran(idNum, catatan);
  }

  @Roles(Role.PESERTA)
  @Post('bulanan/saya')
  buatTagihanBulananSaya(@Body('pendaftaran_id') pendaftaran_id: number, @Req() req: any) {
    if (!pendaftaran_id) throw new BadRequestException('pendaftaran_id wajib diisi');
    return this.service.buatOrGetTagihanBulananSaya(pendaftaran_id, req.user.userId);
  }

  @Roles(Role.PESERTA)
  @Post('kursus-privat/saya')
  buatTagihanKursusPrivatSaya(@Body('pendaftaran_id') pendaftaran_id: number, @Req() req: any) {
    if (!pendaftaran_id) throw new BadRequestException('pendaftaran_id wajib diisi');
    return this.service.buatOrGetTagihanKursusPrivatSaya(pendaftaran_id, req.user.userId);
  }

  @Roles(Role.PESERTA, Role.ADMIN)
  @Post(':id/qris')
  async createQris(@Param('id') id: string, @Req() req: any) {
    const idNum = +id;
    if (isNaN(idNum)) throw new BadRequestException('ID tidak valid');
    return this.service.createQrisTransactionUntukPeserta(idNum, req.user.userId);
  }

  @Public()
  @Post('publik/:id/qris')
  async createQrisPublik(
    @Param('id') id: string,
    @Body('token_publik') token_publik: string,
  ) {
    const idNum = +id;
    if (isNaN(idNum)) throw new BadRequestException('ID tidak valid');
    if (!token_publik)
      throw new BadRequestException('Token publik wajib disertakan');
    const riwayat = await this.service.getRiwayatByToken(token_publik);
    const cocok = riwayat.some((r) => r.id_pembayaran === idNum);
    if (!cocok) throw new BadRequestException('Akses pembayaran tidak sah');

    return this.service.createQrisTransaction(idNum);
  }

  @Public()
  @Get(':id/status-qris')
  statusQris(@Param('id') id: string) {
    const idNum = +id;
    if (isNaN(idNum)) throw new BadRequestException('ID tidak valid');
    return this.service.getStatusQris(idNum);
  }

  @Public()
  @Post('webhook/midtrans')
  webhook(@Body() payload: any) {
    return this.service.handleWebhook(payload);
  }

  @Public()
  @Post('publik')
  buatTagihanPublik(
    @Body('token_publik') token_publik: string,
    @Body('jenis') jenis: JenisPembayaran,
    @Body('bulan_tagihan') bulan_tagihan?: string,
  ) {
    if (!token_publik)
      throw new BadRequestException('token_publik wajib disertakan');
    if (!jenis) throw new BadRequestException('jenis pembayaran wajib diisi');
    return this.service.inputPembayaranPubik(
      token_publik,
      jenis,
      bulan_tagihan,
    );
  }

  @Get('pendaftaran/:pendaftaran_id')
  riwayat(@Param('pendaftaran_id') id: string) {
    const idNum = +id;
    if (isNaN(idNum) || idNum <= 0)
      throw new BadRequestException('ID tidak valid');
    return this.service.getRiwayat(idNum);
  }

  @Get('peserta/:peserta_id')
  riwayatPeserta(@Param('peserta_id') id: string) {
    const idNum = +id;
    if (isNaN(idNum) || idNum <= 0)
      throw new BadRequestException('ID tidak valid');
    return this.service.getRiwayatByPeserta(idNum);
  }

  @Get('status/:pendaftaran_id')
  statusPembayaran(@Param('pendaftaran_id') id: string) {
    const idNum = +id;
    if (isNaN(idNum) || idNum <= 0)
      throw new BadRequestException('ID tidak valid');
    return this.service.getStatusPembayaranPendaftaran(idNum);
  }

  @Public()
  @Get('riwayat-publik/:token')
  riwayatPublik(@Param('token') token: string) {
    return this.service.getRiwayatByToken(token);
  }
}