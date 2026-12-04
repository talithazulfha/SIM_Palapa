import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('kwitansi_counter')
export class KwitansiCounter {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  periode!: string;

  @Column({ default: 0 })
  nomor_terakhir!: number;
}
