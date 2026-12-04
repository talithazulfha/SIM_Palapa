import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn,
} from 'typeorm';
import { Kelas } from '../kelas/kelas.entity';
import { JenisProgram } from '../pendaftaran/pendaftaran.entity';

@Entity('komponen_nilai')
export class KomponenNilai {
  @PrimaryGeneratedColumn()
  id_komponen!: number;

  @ManyToOne(() => Kelas, { eager: true })
  @JoinColumn({ name: 'kelas_id' })
  kelas!: Kelas;

  @Column({ type: 'enum', enum: JenisProgram })
  program!: JenisProgram;

  @Column()
  nama_komponen!: string;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  bobot!: number;

  @Column({ default: true })
  aktif!: boolean;

  @CreateDateColumn()
  created_at!: Date;
}