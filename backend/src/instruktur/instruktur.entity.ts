import {
  Entity, PrimaryGeneratedColumn, Column,
  OneToOne, JoinColumn, CreateDateColumn,
} from 'typeorm';
import { Akun } from '../akun/akun.entity';

@Entity('instruktur')
export class Instruktur {
  @PrimaryGeneratedColumn()
  id_instruktur!: number;

  @OneToOne(() => Akun, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'akun_id' })
  akun!: Akun;

  @Column({ nullable: true })
  ttd_url!: string;

  @Column({ default: true })
  aktif!: boolean;

  @CreateDateColumn()
  created_at!: Date;
}