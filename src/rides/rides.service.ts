import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ride } from './entities/ride.entity';
import { RideStatus } from './enums/ride-status.enum';
import { DriversService } from '../drivers/drivers.service';
import { REDIS_CLIENT } from '../redis/redis.module';
import { Redis } from 'ioredis';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class RidesService {
  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    private readonly driversService: DriversService,
    @Inject(REDIS_CLIENT)
    private readonly redisClient: Redis,
    @InjectQueue('rides') 
    private readonly ridesQueue: Queue,
  ) {}

  async requestRide(riderId: string, pickupLat: number, pickupLng: number, dropoffLat: number, dropoffLng: number): Promise<Ride> {
    const ride = this.rideRepository.create({
      riderId,
      pickupLat,
      pickupLng,
      dropoffLat,
      dropoffLng,
      status: RideStatus.SEARCHING,
    });
    await this.rideRepository.save(ride);

    const rideKey = `ride:${ride.id}`;
    await this.redisClient.hset(rideKey, {
      status: RideStatus.SEARCHING,
      assigned_driver_id: '',
    });

    const nearbyDriverIds = await this.driversService.findNearbyDrivers(pickupLat, pickupLng, 5);
    
    // Simulate notification
    console.log(`[Ride ${ride.id}] Notifying drivers: `, nearbyDriverIds);

    // Schedule timeout check (e.g., 30 seconds)
    await this.ridesQueue.add(
      'check-ride-timeout',
      { rideId: ride.id },
      { delay: 30000 }
    );

    return ride;
  }

  async acceptRide(rideId: string, driverId: string): Promise<{ success: boolean; message: string }> {
    const rideKey = `ride:${rideId}`;

    // LUA Script for atomic ride assignment (Concurrency Handling)
    const luaScript = `
      local status = redis.call('HGET', KEYS[1], 'status')
      if status == 'SEARCHING' then
        redis.call('HSET', KEYS[1], 'status', 'ASSIGNED')
        redis.call('HSET', KEYS[1], 'assigned_driver_id', ARGV[1])
        return 1
      else
        return 0
      end
    `;

    const result = await this.redisClient.eval(luaScript, 1, rideKey, driverId);

    if (result === 1) {
      // Async state sync back to DB
      this.syncRideAssignmentToDb(rideId, driverId);
      return { success: true, message: 'Ride assigned successfully' };
    } else {
      const currentStatus = await this.redisClient.hget(rideKey, 'status');
      return { success: false, message: `Ride no longer available. Current status: ${currentStatus}` };
    }
  }

  async handleRideTimeout(rideId: string) {
    const rideKey = `ride:${rideId}`;
    
    // Atomically check if still SEARCHING and set to TIMEOUT
    const luaScript = `
      local status = redis.call('HGET', KEYS[1], 'status')
      if status == 'SEARCHING' then
        redis.call('HSET', KEYS[1], 'status', 'TIMEOUT')
        return 1
      else
        return 0
      end
    `;
  
    const result = await this.redisClient.eval(luaScript, 1, rideKey);
  
    if (result === 1) {
      await this.rideRepository.update(rideId, { status: RideStatus.TIMEOUT });
      console.log(`[Ride ${rideId}] marked as TIMEOUT because no driver accepted.`);
    }
  }

  private async syncRideAssignmentToDb(rideId: string, driverId: string) {
    try {
      await this.rideRepository.update(rideId, {
        status: RideStatus.ASSIGNED,
        assignedDriverId: driverId,
      });
      console.log(`[Ride ${rideId}] DB synced successfully - Driver ${driverId}`);
    } catch (error) {
      console.error(`[Ride ${rideId}] Failed to sync to DB:`, error);
    }
  }
}
