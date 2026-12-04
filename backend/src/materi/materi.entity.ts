import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn,
} from 'typeorm';
import { Kelas } from '../kelas/kelas.entity';
import { Instruktur } from '../instruktur/instruktur.entity';

@Entity('materi')
export class Materi {
  @PrimaryGeneratedColumn()
  id_materi!: number;

  @ManyToOne(() => Kelas, { eager: true })
  @JoinColumn({ name: 'kelas_id' })
  kelas!: Kelas;

  @ManyToOne(() => Instruktur, { eager: true, nullable: true })
  @JoinColumn({ name: 'instruktur_id' })
  instruktur!: Instruktur;

  @Column()
  judul!: string;

  @Column({ nullable: true, type: 'text' })
  deskripsi!: string;

  @Column({ nullable: true })
  file_url!: string;

  @Column({ nullable: true })
  link_url!: string;

  @Column({ type: 'int', nullable: true })
  pertemuan_ke!: number;

  @Column({ default: true })
  aktif!: boolean;

  @CreateDateColumn()
  created_at!: Date;
}