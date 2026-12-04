import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';
import { Kelas } from '../kelas/kelas.entity';
import { Instruktur } from '../instruktur/instruktur.entity';

// Ketika peserta PPKT kurang memenuhi syarat minimal kehadiran, admin
// menugaskan peserta tsb ke kelas privat tambahan bersama seorang instruktur.
// Instruktur yang ditugaskan itulah yang berhak menginput kehadiran susulan
// peserta ini (bukan admin lagi).
@Entity('penugasan_remedial')
export class PenugasanRemedial {
  @PrimaryGeneratedColumn()
  id_penugasan!: number;

  @ManyToOne(() => Pendaftaran, { eager: true })
  @JoinColumn({ name: 'pendaftaran_id' })
  pendaftaran!: Pendaftaran;

  @ManyToOne(() => Kelas, { eager: true })
  @JoinColumn({ name: 'kelas_id' })
  kelas!: Kelas;

  @ManyToOne(() => Instruktur, { eager: true })
  @JoinColumn({ name: 'instruktur_id' })
  instruktur!: Instruktur;

  @Column({ nullable: true, type: 'text' })
  catatan!: string;

  @Column({ default: true })
  aktif!: boolean;

  @CreateDateColumn()
  created_at!: Date;
}