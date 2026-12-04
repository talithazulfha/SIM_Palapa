import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, UseGuards,
} from '@nestjs/common';
import { TarifService } from './tarif.service';
import { CreateTarifDto, UpdateTarifDto } from './dto/tarif.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../akun/akun.entity';
import { Public } from '../auth/public.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tarif')
export class TarifController {
  constructor(private service: TarifService) {}

  @Public()
  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Roles(Role.ADMIN)
  @Post()
  create(@Body() dto: CreateTarifDto) {
    return this.service.create(dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTarifDto) {
    return this.service.update(+id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(+id);
  }
}
