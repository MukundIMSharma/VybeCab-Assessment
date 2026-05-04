import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { RidesService } from './rides.service';
import { RidesController } from './rides.controller';
import { Ride } from './entities/ride.entity';
import { DriversModule } from '../drivers/drivers.module';
import { RidesProcessor } from './rides.processor';

@Module({
  imports: [
    TypeOrmModule.forFeature([Ride]), 
    DriversModule,
    BullModule.registerQueue({ name: 'rides' })
  ],
  controllers: [RidesController],
  providers: [RidesService, RidesProcessor],
})
export class RidesModule {}
