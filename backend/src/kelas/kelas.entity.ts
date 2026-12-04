import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

export enum JenisProgramKelas {
  PPKT   = 'ppkt',
  PRIVAT = 'privat',
}

@Entity('kelas')
export class Kelas {
  @PrimaryGeneratedColumn()
  id_kelas!: number;

  @Column()
  nama!: string;

  @Column({ type: 'enum', enum: JenisProgramKelas, default: JenisProgramKelas.PPKT })
  jenis_program!: JenisProgramKelas;

  @Column({ default: true })
  aktif!: boolean;

  @Column({ type: 'int', nullable: true, comment: 'Jumlah pertemuan untuk kelas PPKT' })
  jumlah_pertemuan!: number | null;
}