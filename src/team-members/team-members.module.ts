import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminTeamMembersController, PublicTeamMembersController } from './team-members.controller.js';
import { TeamMembersService } from './team-members.service.js';

@Module({ imports: [AuthModule], controllers: [PublicTeamMembersController, AdminTeamMembersController], providers: [TeamMembersService] })
export class TeamMembersModule {}
