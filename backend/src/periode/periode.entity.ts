import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { JenisProgram } from '../pendaftaran/pendaftaran.entity';

@Entity('periode_pendaftaran')
export class PeriodePendaftaran {
  @PrimaryGeneratedColumn()
  id_periode!: number;

  @Column({ type: 'enum', enum: ['ppkt', 'privat'], default: 'ppkt' })
  program!: JenisProgram;

  @Column()
  nama_periode!: string;

  @Column({ type: 'date' })
  tanggal_buka!: Date;

  @Column({ type: 'date' })
  tanggal_tutup!: Date;

  @Column()
  bulan_mulai_tagihan!: string; // Format: YYYY-MM

  @Column({ default: false })
  aktif!: boolean;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
