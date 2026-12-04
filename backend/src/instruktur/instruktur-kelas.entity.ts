import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn, Unique,
} from 'typeorm';
import { Instruktur } from './instruktur.entity';
import { Kelas } from '../kelas/kelas.entity';

@Entity('instruktur_kelas')
@Unique(['instruktur', 'kelas', 'tanggal_mulai'])
export class InstrukturKelas {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Instruktur, { eager: true })
  @JoinColumn({ name: 'instruktur_id' })
  instruktur!: Instruktur;

  @ManyToOne(() => Kelas, { eager: true })
  @JoinColumn({ name: 'kelas_id' })
  kelas!: Kelas;

  @Column({ type: 'date' })
  tanggal_mulai!: string;

  @Column({ type: 'date', nullable: true })
  tanggal_berhenti!: string;

  @Column({ default: true })
  is_aktif!: boolean;

  @CreateDateColumn()
  created_at!: Date;
}