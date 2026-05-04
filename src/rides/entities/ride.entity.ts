import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { RideStatus } from '../enums/ride-status.enum';
import { Driver } from '../../drivers/entities/driver.entity';

@Entity('rides')
export class Ride {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  riderId: string; // Storing as simple UUID string for the assignment

  @Column('float')
  pickupLat: number;

  @Column('float')
  pickupLng: number;

  @Column('float')
  dropoffLat: number;

  @Column('float')
  dropoffLng: number;

  @Column({
    type: 'enum',
    enum: RideStatus,
    default: RideStatus.REQUESTED,
  })
  status: RideStatus;

  @Column({ type: 'uuid', nullable: true })
  assignedDriverId: string;

  @ManyToOne(() => Driver, { nullable: true })
  @JoinColumn({ name: 'assignedDriverId' })
  assignedDriver: Driver;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
