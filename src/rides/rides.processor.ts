import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { RidesService } from './rides.service';
import { Logger } from '@nestjs/common';

@Processor('rides')
export class RidesProcessor extends WorkerHost {
  private readonly logger = new Logger(RidesProcessor.name);

  constructor(private readonly ridesService: RidesService) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    if (job.name === 'check-ride-timeout') {
      const { rideId } = job.data;
      this.logger.log(`Processing timeout check for ride ${rideId}`);
      await this.ridesService.handleRideTimeout(rideId);
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error) {
    this.logger.error(`Job ${job.id} failed with error: ${error.message}`);
  }
}
