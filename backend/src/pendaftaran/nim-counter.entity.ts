import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('nim_counter')
export class NimCounter {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  tipe!: string;

  @Column({ default: 0 })
  nomor_terakhir!: number;
}
