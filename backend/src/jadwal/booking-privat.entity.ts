import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { JadwalInstruktur } from './jadwal-instruktur.entity';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';

export enum StatusBooking {
  AKTIF = 'aktif',
  BERHENTI = 'berhenti',
}

// Pilihan jadwal instruktur oleh peserta Privat.
// Satu pendaftaran privat hanya boleh punya SATU booking berstatus AKTIF
// pada satu waktu (tidak bisa ambil jadwal dari beberapa instruktur sekaligus).
@Entity('booking_privat')
export class BookingPrivat {
  @PrimaryGeneratedColumn()
  id_booking!: number;

  @ManyToOne(() => JadwalInstruktur, { eager: true })
  @JoinColumn({ name: 'jadwal_id' })
  jadwal!: JadwalInstruktur;

  @ManyToOne(() => Pendaftaran, { eager: true })
  @JoinColumn({ name: 'pendaftaran_id' })
  pendaftaran!: Pendaftaran;

  @Column({ type: 'enum', enum: StatusBooking, default: StatusBooking.AKTIF })
  status!: StatusBooking;

  @CreateDateColumn()
  created_at!: Date;
}