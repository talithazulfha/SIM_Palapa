import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';
import { JenisPembayaran } from '../pembayaran/pembayaran.entity';
import { JenisProgram } from '../pendaftaran/pendaftaran.entity';

@Entity('tarif_pembayaran')
export class Tarif {
  @PrimaryGeneratedColumn()
  id_tarif!: number;

  @Column({ type: 'enum', enum: JenisProgram })
  program!: JenisProgram;

  @Column({ type: 'enum', enum: JenisPembayaran })
  jenis!: JenisPembayaran;

  @Column({ type: 'int' })
  nominal!: number;

  @Column({ default: true })
  aktif!: boolean;

  @Column({ nullable: true, type: 'text' })
  keterangan!: string;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
