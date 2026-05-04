import { Controller, Post, Body, Param } from '@nestjs/common';
import { RidesService } from './rides.service';

@Controller('rides')
export class RidesController {
  constructor(private readonly ridesService: RidesService) {}

  @Post('request')
  async requestRide(
    @Body('riderId') riderId: string,
    @Body('pickupLat') pickupLat: number,
    @Body('pickupLng') pickupLng: number,
    @Body('dropoffLat') dropoffLat: number,
    @Body('dropoffLng') dropoffLng: number,
  ) {
    return this.ridesService.requestRide(riderId, pickupLat, pickupLng, dropoffLat, dropoffLng);
  }

  @Post(':id/accept')
  async acceptRide(
    @Param('id') rideId: string,
    @Body('driverId') driverId: string,
  ) {
    return this.ridesService.acceptRide(rideId, driverId);
  }
}
