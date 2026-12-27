import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminEmployeesController, PublicEmployeesController } from './employees.controller.js';
import { EmployeesService } from './employees.service.js';

@Module({ imports: [AuthModule], controllers: [PublicEmployeesController, AdminEmployeesController], providers: [EmployeesService] })
export class EmployeesModule {}
