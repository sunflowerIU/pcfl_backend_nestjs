import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminBoardMembersController, PublicBoardMembersController } from './board-members.controller.js';
import { BoardMembersService } from './board-members.service.js';

@Module({ imports: [AuthModule], controllers: [PublicBoardMembersController, AdminBoardMembersController], providers: [BoardMembersService] })
export class BoardMembersModule {}
