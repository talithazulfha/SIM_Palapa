import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn, Unique,
} from 'typeorm';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';
import { KomponenNilai } from './komponen-nilai.entity';
import { Instruktur } from '../instruktur/instruktur.entity';
import { PeriodePenilaianPPKT } from './periode-penilaian-ppkt.entity'; // <-- BARU

export enum StatusNilai {
  DRAFT     = 'draft',
  SUBMITTED = 'submitted',
  APPROVED  = 'approved',
  REJECTED  = 'rejected',
}

@Entity('nilai_peserta')
@Unique(['pendaftaran', 'komponen'])
export class NilaiPeserta {
  @PrimaryGeneratedColumn()
  id_nilai!: number;

  @ManyToOne(() => Pendaftaran, { eager: false })
  @JoinColumn({ name: 'pendaftaran_id' })
  pendaftaran!: Pendaftaran;

  @ManyToOne(() => KomponenNilai, { eager: true })
  @JoinColumn({ name: 'komponen_id' })
  komponen!: KomponenNilai;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  nilai_angka!: number;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  bobot_snapshot!: number;

  @Column({ type: 'enum', enum: StatusNilai, default: StatusNilai.DRAFT })
  status!: StatusNilai;

  @Column({ nullable: true, type: 'text' })
  catatan_reject!: string;

  @ManyToOne(() => Instruktur, { nullable: true, eager: true })
  @JoinColumn({ name: 'instruktur_id' })
  instruktur!: Instruktur;

  @ManyToOne(() => PeriodePenilaianPPKT, { nullable: true, eager: true })
  @JoinColumn({ name: 'periode_penilaian_id' })
  periode_penilaian?: PeriodePenilaianPPKT;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}