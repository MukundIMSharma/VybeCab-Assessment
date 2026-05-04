import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Driver } from './entities/driver.entity';
import { REDIS_CLIENT } from '../redis/redis.module';
import { Redis } from 'ioredis';

@Injectable()
export class DriversService {
  private readonly DRIVER_LOCATION_KEY = 'driver_locations';

  constructor(
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @Inject(REDIS_CLIENT)
    private readonly redisClient: Redis,
  ) {}

  async create(name: string): Promise<Driver> {
    const driver = this.driverRepository.create({ name });
    return this.driverRepository.save(driver);
  }

  async updateLocation(driverId: string, lat: number, lng: number): Promise<void> {
    const driver = await this.driverRepository.findOne({ where: { id: driverId } });
    if (!driver) {
      throw new NotFoundException('Driver not found');
    }
    
    // GEOADD key longitude latitude member
    await this.redisClient.geoadd(this.DRIVER_LOCATION_KEY, lng, lat, driverId);
  }

  async findNearbyDrivers(lat: number, lng: number, radiusKm: number = 5): Promise<string[]> {
    // GEORADIUS key longitude latitude radius unit [WITHDIST] [WITHCOORD] [WITHHASH] [COUNT count] [ASC|DESC]
    const drivers = await this.redisClient.georadius(
      this.DRIVER_LOCATION_KEY,
      lng,
      lat,
      radiusKm,
      'km',
      'ASC'
    );
    
    return drivers as string[];
  }
}
