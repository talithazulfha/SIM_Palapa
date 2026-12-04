import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn, CreateDateColumn, Index,
} from 'typeorm';
import { Pendaftaran } from '../pendaftaran/pendaftaran.entity';

export enum JenisPembayaran {
  PENDAFTARAN  = 'pendaftaran',
  GEDUNG       = 'gedung',
  BULANAN      = 'bulanan',
  BIAYA_KURSUS = 'biaya_kursus',
}

export enum StatusPembayaran {
  MENUNGGU = 'menunggu',
  APPROVED = 'approved',
  DITOLAK  = 'ditolak',
}

@Index('idx_pembayaran_kursus_unique', ['pendaftaran'], {
  unique: true,
  where: `jenis = 'biaya_kursus'`,
})
@Index('idx_pembayaran_bulanan_unique', ['pendaftaran', 'bulan_tagihan'], {
  unique: true,
  where: `jenis = 'bulanan'`,
})
@Entity('pembayaran')
export class Pembayaran {
  @PrimaryGeneratedColumn()
  id_pembayaran!: number;

  @ManyToOne(() => Pendaftaran, { eager: true })
  @JoinColumn({ name: 'pendaftaran_id' })
  pendaftaran!: Pendaftaran;

  @Column({ type: 'enum', enum: JenisPembayaran })
  jenis!: JenisPembayaran;

  @Column({ type: 'int' })
  nominal!: number;

  @Column({ type: 'enum', enum: StatusPembayaran, default: StatusPembayaran.MENUNGGU })
  status!: StatusPembayaran;

  @Column({ nullable: true, unique: true })
  nomor_kwitansi!: string;

  @Column({ nullable: true })
  bulan_tagihan!: string;

  @Column({ nullable: true, type: 'text' })
  catatan!: string;

  @Column({ nullable: true })
  bukti_url!: string;

  @Column({ nullable: true })
  midtrans_order_id!: string;

  @Column({ nullable: true, type: 'text' })
  midtrans_qr_string!: string;

  @Column({ nullable: true })
  midtrans_expired_time!: Date;

  @Column({ nullable: true })
  midtrans_transaction_id!: string;

  @CreateDateColumn()
  tanggal_input!: Date;

  @Column({ nullable: true })
  tanggal_approved!: Date;
}