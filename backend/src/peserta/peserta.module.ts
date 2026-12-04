import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { Peserta } from './peserta.entity';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';
import { PesertaController } from './peserta.controller';
import { PesertaService } from './peserta.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Peserta, Pendaftaran]),
    MulterModule.register(),
  ],
  controllers: [PesertaController],
  providers  : [PesertaService],
  exports    : [PesertaService, TypeOrmModule],
})
export class PesertaModule {}
