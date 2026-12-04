import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Kelas } from '../kelas/kelas.entity';
import { Instruktur } from '../instruktur/instruktur.entity';
import { HariEnum } from './jadwal-instruktur.entity';

// Jadwal masuk kelas PPKT yang disusun oleh admin: hari, jam, dan
// instruktur yang mengajar. Admin wajib memastikan tidak bentrok dengan
// jadwal privat maupun jadwal PPKT lain milik instruktur yang sama.
@Entity('jadwal_ppkt')
export class JadwalPPKT {
  @PrimaryGeneratedColumn()
  id_jadwal_ppkt!: number;

  @ManyToOne(() => Kelas, { eager: true })
  @JoinColumn({ name: 'kelas_id' })
  kelas!: Kelas;

  @ManyToOne(() => Instruktur, { eager: true })
  @JoinColumn({ name: 'instruktur_id' })
  instruktur!: Instruktur;

  @Column({ type: 'enum', enum: HariEnum })
  hari!: HariEnum;

  @Column({ type: 'time' })
  jam_mulai!: string;

  @Column({ type: 'time' })
  jam_selesai!: string;

  @Column({ default: true })
  aktif!: boolean;

  @CreateDateColumn()
  created_at!: Date;
}