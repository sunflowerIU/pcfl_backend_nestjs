import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminQrController, QrRedirectController } from './qr.controller.js';
import { QrService } from './qr.service.js';

@Module({ imports: [AuthModule], controllers: [QrRedirectController, AdminQrController], providers: [QrService] })
export class QrModule {}
