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
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';

// Status kehadiran khusus pertemuan Privat (1-on-1). Kelas PPKT tetap
// memakai absensi_ppkt per-peserta seperti biasa; kolom ini cuma relevan
// untuk baris pertemuan yang punya `pendaftaran` (privat).
export enum StatusKehadiranPrivat {
  HADIR = 'hadir',
  IZIN  = 'izin',
  SAKIT = 'sakit',
  BATAL = 'batal',
}

@Entity('pertemuan')
export class Pertemuan {
  @PrimaryGeneratedColumn()
  id_pertemuan!: number;

  @ManyToOne(() => Kelas, { eager: true })
  @JoinColumn({ name: 'kelas_id' })
  kelas!: Kelas;

  @ManyToOne(() => Instruktur, { eager: true, nullable: true })
  @JoinColumn({ name: 'instruktur_id' })
  instruktur!: Instruktur;

  @ManyToOne(() => Pendaftaran, { nullable: true, eager: false })
  @JoinColumn({ name: 'pendaftaran_id' })
  pendaftaran!: Pendaftaran;

  @Column({ type: 'int' })
  pertemuan_ke!: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  tanggal!: Date;

  // Hanya dipakai untuk pertemuan Privat. Default HADIR supaya baris
  // pertemuan PPKT lama (yang gak punya konsep ini) tetap valid.
  @Column({ type: 'enum', enum: StatusKehadiranPrivat, default: StatusKehadiranPrivat.HADIR })
  status_kehadiran!: StatusKehadiranPrivat;

  @Column({ nullable: true, type: 'text' })
  catatan!: string;

  @CreateDateColumn()
  created_at!: Date;
}
