import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, Unique,
} from 'typeorm';
import { Pertemuan } from '../pertemuan/pertemuan.entity';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';

export enum StatusKehadiran {
  HADIR       = 'hadir',
  TIDAK_HADIR = 'tidak_hadir',
  IZIN        = 'izin',
  SAKIT       = 'sakit',
}

@Entity('absensi_ppkt')
@Unique(['pertemuan', 'pendaftaran'])
export class AbsensiPPKT {
  @PrimaryGeneratedColumn()
  id_absensi!: number;

  @ManyToOne(() => Pertemuan, { eager: true })
  @JoinColumn({ name: 'pertemuan_id' })
  pertemuan!: Pertemuan;

  @ManyToOne(() => Pendaftaran, { eager: true })
  @JoinColumn({ name: 'pendaftaran_id' })
  pendaftaran!: Pendaftaran;

  @Column({ type: 'enum', enum: StatusKehadiran, default: StatusKehadiran.TIDAK_HADIR })
  status!: StatusKehadiran;
}