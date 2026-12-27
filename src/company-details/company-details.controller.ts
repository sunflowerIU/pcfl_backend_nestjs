import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { AdminAccessGuard } from '../auth/admin-access.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { success } from '../common/response.js';
import { CompanyDetailsService } from './company-details.service.js';
import { updateCompanyDetailsSchema, type UpdateCompanyDetailsInput } from './company-details.schemas.js';

@Controller('api/public/company-details')
export class PublicCompanyDetailsController {
  constructor(private readonly companyDetails: CompanyDetailsService) {}

  @Get()
  async get() {
    return success(await this.companyDetails.get());
  }
}

@Controller('api/admin/company-details')
@UseGuards(JwtAuthGuard, AdminAccessGuard)
export class AdminCompanyDetailsController {
  constructor(private readonly companyDetails: CompanyDetailsService) {}

  @Get()
  async get() {
    return success(await this.companyDetails.get());
  }

  @Put()
  async update(@Body({ schema: updateCompanyDetailsSchema }) body: UpdateCompanyDetailsInput) {
    return success(await this.companyDetails.update(body), 'Company details updated');
  }
}
