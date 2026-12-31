import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { AdminAccessGuard } from '../auth/admin-access.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { success } from '../common/response.js';
import { paginated, paginationSchema, type PaginationInput } from '../common/pagination.js';
import { memberOrderSchema, type MemberOrderInput } from '../common/member-order.js';
import { BoardMembersService } from './board-members.service.js';
import { createBoardMemberSchema, updateBoardMemberSchema, type CreateBoardMemberInput, type UpdateBoardMemberInput } from './board-members.schemas.js';

@Controller('api/public/board_members')
export class PublicBoardMembersController {
  constructor(private readonly members: BoardMembersService) {}
  @Get()
  async list() { return success(await this.members.list(true)); }
}

@Controller('api/admin/board_members')
@UseGuards(JwtAuthGuard, AdminAccessGuard)
export class AdminBoardMembersController {
  constructor(private readonly members: BoardMembersService) {}
  @Get()
  async list(@Query({ schema: paginationSchema }) pagination: PaginationInput) {
    const [data, total] = await this.members.listPage(pagination);
    return paginated(data, total, pagination);
  }
  @Get('order')
  async listOrder() { return success(await this.members.list()); }
  @Put('order')
  async reorder(@Body({ schema: memberOrderSchema }) body: MemberOrderInput) {
    return success(await this.members.reorder(body.ids), 'Board member order updated');
  }
  @Post()
  async create(@Body({ schema: createBoardMemberSchema }) body: CreateBoardMemberInput, @Req() req: AuthenticatedRequest) {
    return success(await this.members.create(body, req.user.id), 'Board member created');
  }
  @Put(':id')
  async update(@Param('id', { schema: z.uuid() }) id: string, @Body({ schema: updateBoardMemberSchema }) body: UpdateBoardMemberInput) {
    return success(await this.members.update(id, body), 'Board member updated');
  }
  @Delete(':id')
  async remove(@Param('id', { schema: z.uuid() }) id: string) { return success(await this.members.remove(id)); }
}
