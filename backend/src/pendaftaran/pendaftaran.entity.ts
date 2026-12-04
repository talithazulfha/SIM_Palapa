import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Peserta } from '../peserta/peserta.entity';
import { PeriodePendaftaran } from '../periode/periode.entity';

export enum JenisProgram {
  PPKT = 'ppkt',
  PRIVAT = 'privat',
}

export enum StatusPendaftaran {
  MENUNGGU_PEMBAYARAN = 'menunggu_pembayaran',
  AKTIF = 'aktif',
  SELESAI = 'selesai',
  BATAL = 'batal',
}

@Entity('pendaftaran')
export class Pendaftaran {
  @PrimaryGeneratedColumn()
  id_pendaftaran!: number;

  @ManyToOne(() => Peserta, { eager: true })
  @JoinColumn({ name: 'peserta_id' })
  peserta!: Peserta;

  @ManyToOne(() => PeriodePendaftaran, { nullable: true, eager: true })
  @JoinColumn({ name: 'periode_id' })
  periode!: PeriodePendaftaran;

  @Column({ type: 'enum', enum: JenisProgram })
  program!: JenisProgram;

  @Column({
    type: 'enum',
    enum: StatusPendaftaran,
    default: StatusPendaftaran.MENUNGGU_PEMBAYARAN,
  })
  status!: StatusPendaftaran;

  @Column({ nullable: true, unique: true })
  nomor_identitas!: string;

  @Column({ nullable: true, unique: true })
  token_publik!: string;

  @Column({ nullable: true, unique: true })
  nomor_sertifikat!: string;

  @Column({ nullable: true })
  tanggal_terbit_sertifikat!: string;

  @Column({ nullable: true })
  nama_instruktur_snapshot!: string;

  @Column({ nullable: true })
  ttd_instruktur_snapshot!: string;

  @Column({ default: false })
  sertifikat_generated!: boolean;

  @Column({ type: 'jsonb', nullable: true })
  snapshot_sertifikat!: object | null;

  @CreateDateColumn()
  tanggal_daftar!: Date;

  @Column({ type: 'date', nullable: true })
  tanggal_selesai?: string;

  @UpdateDateColumn()
  updated_at!: Date;
}
