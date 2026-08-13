import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { CompaniesController } from './companies.controller';
import { CompaniesService } from './companies.service';
import { CompanyContextGuard } from './company-context.guard';

@Module({
  controllers: [CompaniesController],
  providers: [
    CompaniesService,
    { provide: APP_GUARD, useClass: CompanyContextGuard },
  ],
  exports: [CompaniesService],
})
export class CompaniesModule {}
