import {
  Entity, PrimaryGeneratedColumn, OneToOne,
  JoinColumn, Column, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';
import { Akun } from '../akun/akun.entity';
import { JenisProgram } from '../pendaftaran/pendaftaran.entity';

@Entity('peserta')
export class Peserta {
  @PrimaryGeneratedColumn()
  id_peserta!: number;

  @OneToOne(() => Akun, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'akun_id' })
  akun!: Akun;

  @Column({ nullable: true })
  tempat_lahir?: string;

  @Column({ type: 'date', nullable: true })
  tanggal_lahir?: string;

  @Column({ type: 'enum', enum: ['L', 'P'], nullable: true })
  jenis_kelamin?: 'L' | 'P';

  @Column({ nullable: true })
  asal_sekolah?: string;

  @Column({ nullable: true })
  alamat?: string;

  @Column({ nullable: true })
  nama_ayah?: string;

  @Column({ nullable: true })
  nama_ibu?: string;

  @Column({ nullable: true })
  ktp_url!: string;

  @Column({ nullable: true })
  kk_url!: string;

  @Column({ nullable: true })
  ijazah_url!: string;

  @Column({ nullable: true })
  pas_foto_url!: string;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}