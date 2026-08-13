import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Roles, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { STAFF_ROLES } from '../users/enums/user-role.enum';
import { RequireSection } from '../access-control/require-section.decorator';
import { PermissionLevel, PermissionSection } from '../generated/prisma/client';
import { SuppliersService } from './suppliers.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { ListSuppliersQueryDto } from './dto/list-suppliers-query.dto';
import { CreateSupplierPaymentDto } from './dto/create-supplier-payment.dto';
import { UpdateSupplierPaymentStatusDto } from './dto/update-supplier-payment-status.dto';
import { ListSupplierPaymentsQueryDto } from './dto/list-supplier-payments-query.dto';

const MANAGE_ROLES = STAFF_ROLES;
const READ_ROLES = STAFF_ROLES;

@Controller('api/suppliers')
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Get('kpis')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.SUPPLIERS, PermissionLevel.VIEW)
  getKpis() {
    return this.suppliersService.getKpis();
  }

  @Post()
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.SUPPLIERS, PermissionLevel.EDIT)
  create(@Body() dto: CreateSupplierDto, @Session() session: UserSession) {
    return this.suppliersService.create(dto, session.user.id);
  }

  @Get()
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.SUPPLIERS, PermissionLevel.VIEW)
  findAll(@Query() query: ListSuppliersQueryDto) {
    return this.suppliersService.findAll(query);
  }

  @Post('payments')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.SUPPLIERS, PermissionLevel.EDIT)
  createPayment(
    @Body() dto: CreateSupplierPaymentDto,
    @Session() session: UserSession,
  ) {
    return this.suppliersService.createPayment(dto, session.user.id);
  }

  @Get('payments')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.SUPPLIERS, PermissionLevel.VIEW)
  listPayments(@Query() query: ListSupplierPaymentsQueryDto) {
    return this.suppliersService.listPayments(query);
  }

  @Patch('payments/:id/status')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.SUPPLIERS, PermissionLevel.EDIT)
  updatePaymentStatus(
    @Param('id') id: string,
    @Body() dto: UpdateSupplierPaymentStatusDto,
    @Session() session: UserSession,
  ) {
    return this.suppliersService.updatePaymentStatus(id, dto, session.user.id);
  }

  @Get(':id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.SUPPLIERS, PermissionLevel.VIEW)
  findOne(@Param('id') id: string) {
    return this.suppliersService.findOne(id);
  }

  @Patch(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.SUPPLIERS, PermissionLevel.EDIT)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateSupplierDto,
    @Session() session: UserSession,
  ) {
    return this.suppliersService.update(id, dto, session.user.id);
  }

  @Delete(':id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.SUPPLIERS, PermissionLevel.EDIT)
  remove(@Param('id') id: string, @Session() session: UserSession) {
    return this.suppliersService.remove(id, session.user.id);
  }
}
