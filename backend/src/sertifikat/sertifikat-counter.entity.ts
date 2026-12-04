import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('sertifikat_counter')
export class SertifikatCounter {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  tipe!: string;

  @Column({ default: 0 })
  nomor_terakhir!: number;
}
