import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Instruktur } from '../instruktur/instruktur.entity';

export enum HariEnum {
  SENIN = 'senin',
  SELASA = 'selasa',
  RABU = 'rabu',
  KAMIS = 'kamis',
  JUMAT = 'jumat',
  SABTU = 'sabtu',
  MINGGU = 'minggu',
}

// Slot ketersediaan mengajar mingguan milik instruktur.
// Dipakai sebagai basis peserta Privat memilih jadwal, dan juga
// dicek supaya tidak bentrok dengan jadwal PPKT instruktur yang sama.
@Entity('jadwal_instruktur')
export class JadwalInstruktur {
  @PrimaryGeneratedColumn()
  id_jadwal!: number;

  @ManyToOne(() => Instruktur, { eager: true })
  @JoinColumn({ name: 'instruktur_id' })
  instruktur!: Instruktur;

  @Column({ type: 'enum', enum: HariEnum })
  hari!: HariEnum;

  @Column({ type: 'time' })
  jam_mulai!: string;

  @Column({ type: 'time' })
  jam_selesai!: string;

  @Column({ type: 'int', default: 6 })
  kuota!: number;

  @Column({ default: true })
  aktif!: boolean;

  @CreateDateColumn()
  created_at!: Date;
}