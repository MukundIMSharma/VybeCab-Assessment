import { Controller, Post, Body, Param, Put } from '@nestjs/common';
import { DriversService } from './drivers.service';

@Controller('drivers')
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @Post()
  create(@Body('name') name: string) {
    return this.driversService.create(name);
  }

  @Put(':id/location')
  async updateLocation(
    @Param('id') id: string,
    @Body('lat') lat: number,
    @Body('lng') lng: number,
  ) {
    await this.driversService.updateLocation(id, lat, lng);
    return { success: true, message: 'Location updated' };
  }
}
