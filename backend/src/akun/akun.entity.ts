import { Peserta } from '../peserta/peserta.entity';
import { Instruktur } from '../instruktur/instruktur.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
} from 'typeorm';

export enum Role {
  ADMIN = 'admin',
  INSTRUKTUR = 'instruktur',
  PESERTA = 'peserta',
  PIMPINAN = 'pimpinan',
}

@Entity('akun')
export class Akun {
  @PrimaryGeneratedColumn()
  id_akun!: number;

  @Column({ unique: true })
  username!: string;

  @Column()
  password_hash!: string;

  @Column({ type: 'enum', enum: Role })
  role!: Role;

  @Column()
  nama!: string;

  @Column({ nullable: true })
  no_hp?: string;

  @Column({ nullable: true, unique: true })
  nik?: string;

  @Column({ default: true })
  status_aktif!: boolean;

  @Column({ default: false })
  wajib_ganti_password!: boolean;

  @Column({ nullable: true })
  ttd_url?: string;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @OneToOne(() => Peserta, (peserta) => peserta.akun, {
    nullable: true,
    eager: false,
  })
  peserta?: Peserta;

  @OneToOne(() => Instruktur, (instruktur) => instruktur.akun, {
    nullable: true,
    eager: false,
  })
  instruktur?: Instruktur;
}
