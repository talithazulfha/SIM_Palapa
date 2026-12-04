import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('periode_penilaian_ppkt')
export class PeriodePenilaianPPKT {
  @PrimaryGeneratedColumn()
  id_periode_penilaian!: number;

  @Column()
  nama_periode!: string;

  @Column({ type: 'date', nullable: true })
  tanggal_buka!: Date;

  @Column({ type: 'date', nullable: true })
  tanggal_tutup!: Date;

  @Column({ default: false })
  aktif!: boolean;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
