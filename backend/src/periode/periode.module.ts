import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PeriodePendaftaran } from './periode.entity';
import { PeriodeService } from './periode.service';
import { PeriodeController } from './periode.controller';

@Module({
  imports: [TypeOrmModule.forFeature([PeriodePendaftaran])],
  providers: [PeriodeService],
  controllers: [PeriodeController],
  exports: [PeriodeService],
})
export class PeriodeModule {}
