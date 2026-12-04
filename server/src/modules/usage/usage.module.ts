import { Module } from '@nestjs/common';
import { S3Service } from '../s3/s3.service';
import { AdminController } from './admin.controller';
import { CustomerRepository } from './customers.repository';
import { UsageController } from './usage.controller';
import { UsageRepository } from './usage.repository';
import { UsageService } from './usage.service';

@Module({
  controllers: [UsageController, AdminController],
  providers: [CustomerRepository, S3Service, UsageService, UsageRepository],
  exports: [UsageService, UsageRepository, CustomerRepository],
})
export class UsageModule {}
