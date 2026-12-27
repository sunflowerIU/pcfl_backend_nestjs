import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminCompanyDetailsController, PublicCompanyDetailsController } from './company-details.controller.js';
import { CompanyDetailsService } from './company-details.service.js';

@Module({
  imports: [AuthModule],
  controllers: [PublicCompanyDetailsController, AdminCompanyDetailsController],
  providers: [CompanyDetailsService],
})
export class CompanyDetailsModule {}
