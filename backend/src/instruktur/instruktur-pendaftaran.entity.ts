import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn,
} from 'typeorm';
import { Instruktur } from './instruktur.entity';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';

@Entity('instruktur_pendaftaran')
export class InstrukturPendaftaran {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Instruktur, { eager: true })
  @JoinColumn({ name: 'instruktur_id' })
  instruktur!: Instruktur;

  @ManyToOne(() => Pendaftaran, { eager: true })
  @JoinColumn({ name: 'pendaftaran_id' })
  pendaftaran!: Pendaftaran;

  @Column({ type: 'date' })
  tanggal_mulai!: string;

  @Column({ type: 'date', nullable: true })
  tanggal_berhenti!: string;

  @Column({ default: true })
  is_aktif!: boolean;

  @CreateDateColumn()
  created_at!: Date;
}