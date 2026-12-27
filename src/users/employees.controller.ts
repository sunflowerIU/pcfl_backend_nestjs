import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { AdminAccessGuard } from '../auth/admin-access.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { success } from '../common/response.js';
import { paginated, paginationSchema, type PaginationInput } from '../common/pagination.js';
import { EmployeesService } from './employees.service.js';
import { createEmployeeSchema, resetPasswordSchema, updateEmployeeSchema, updateRoleSchema, type CreateEmployeeInput, type ResetPasswordInput, type UpdateEmployeeInput, type UpdateRoleInput } from './employees.schemas.js';

@Controller('api/public/employees')
export class PublicEmployeesController {
  constructor(private readonly employees: EmployeesService) {}
  @Get()
  async list() { return success(await this.employees.publicList()); }
}

@Controller('api/admin/employees')
@UseGuards(JwtAuthGuard, AdminAccessGuard)
export class AdminEmployeesController {
  constructor(private readonly employees: EmployeesService) {}
  @Get()
  async list(@Query({ schema: paginationSchema }) pagination: PaginationInput) {
    const [data, total] = await this.employees.listPage(pagination);
    return paginated(data, total, pagination);
  }
  @Get(':id')
  async get(@Param('id', { schema: z.uuid() }) id: string) { return success(await this.employees.get(id)); }
  @Post()
  async create(@Body({ schema: createEmployeeSchema }) body: CreateEmployeeInput) {
    return success(await this.employees.create(body), 'Employee created successfully');
  }
  @Put(':id')
  async update(@Param('id', { schema: z.uuid() }) id: string, @Body({ schema: updateEmployeeSchema }) body: UpdateEmployeeInput, @Req() req: AuthenticatedRequest) {
    return success(await this.employees.update(id, body, req.user), 'Employee updated');
  }
  @Delete(':id')
  async remove(@Param('id', { schema: z.uuid() }) id: string, @Req() req: AuthenticatedRequest) {
    return success(await this.employees.remove(id, req.user));
  }
  @Patch(':id/role')
  async role(@Param('id', { schema: z.uuid() }) id: string, @Body({ schema: updateRoleSchema }) body: UpdateRoleInput, @Req() req: AuthenticatedRequest) {
    return success(await this.employees.updateRole(id, body, req.user), 'Role updated');
  }
  @Post(':id/reset-password')
  @HttpCode(200)
  async password(@Param('id', { schema: z.uuid() }) id: string, @Body({ schema: resetPasswordSchema }) body: ResetPasswordInput, @Req() req: AuthenticatedRequest) {
    return success(await this.employees.resetPassword(id, body, req.user));
  }
}
