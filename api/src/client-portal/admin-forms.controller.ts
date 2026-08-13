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
import { DynamicFormsService } from './dynamic-forms.service';
import { FormResponsesService } from './form-responses.service';
import { InvoicesService } from './invoices.service';
import { CreateDynamicFormDto } from './dto/create-dynamic-form.dto';
import { UpdateDynamicFormDto } from './dto/update-dynamic-form.dto';
import { ListFormResponsesQueryDto } from './dto/list-form-responses-query.dto';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { ListInvoicesQueryDto } from './dto/list-invoices-query.dto';

const MANAGE_ROLES = STAFF_ROLES;
const READ_ROLES = STAFF_ROLES;
const INVOICE_MANAGE_ROLES = STAFF_ROLES;

@Controller('api/client-portal/admin')
export class AdminFormsController {
  constructor(
    private readonly dynamicFormsService: DynamicFormsService,
    private readonly formResponsesService: FormResponsesService,
    private readonly invoicesService: InvoicesService,
  ) {}

  // ── Formulários dinâmicos (templates) ──────────────────────────────────────

  @Post('forms')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CLIENT_PORTAL, PermissionLevel.EDIT)
  createForm(
    @Body() dto: CreateDynamicFormDto,
    @Session() session: UserSession,
  ) {
    return this.dynamicFormsService.create(dto, session.user.id);
  }

  @Get('forms')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.CLIENT_PORTAL, PermissionLevel.VIEW)
  findAllForms(@Query('activeOnly') activeOnly?: string) {
    return this.dynamicFormsService.findAll(activeOnly === 'true');
  }

  @Get('forms/:id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.CLIENT_PORTAL, PermissionLevel.VIEW)
  findOneForm(@Param('id') id: string) {
    return this.dynamicFormsService.findOne(id);
  }

  @Patch('forms/:id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CLIENT_PORTAL, PermissionLevel.EDIT)
  updateForm(
    @Param('id') id: string,
    @Body() dto: UpdateDynamicFormDto,
    @Session() session: UserSession,
  ) {
    return this.dynamicFormsService.update(id, dto, session.user.id);
  }

  @Delete('forms/:id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.CLIENT_PORTAL, PermissionLevel.EDIT)
  removeForm(@Param('id') id: string, @Session() session: UserSession) {
    return this.dynamicFormsService.remove(id, session.user.id);
  }

  // ── Respostas a formulários ──────────────────────────────────────────────────

  @Get('form-responses')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.CLIENT_PORTAL, PermissionLevel.VIEW)
  findAllResponses(@Query() query: ListFormResponsesQueryDto) {
    return this.formResponsesService.findAll(query);
  }

  @Get('form-responses/:id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.CLIENT_PORTAL, PermissionLevel.VIEW)
  findOneResponse(@Param('id') id: string) {
    return this.formResponsesService.findOne(id);
  }

  // ── Facturas/recibos ──────────────────────────────────────────────────────────

  @Post('invoices')
  @Roles(INVOICE_MANAGE_ROLES)
  @RequireSection(PermissionSection.CLIENT_PORTAL, PermissionLevel.EDIT)
  createInvoice(
    @Body() dto: CreateInvoiceDto,
    @Session() session: UserSession,
  ) {
    return this.invoicesService.create(dto, session.user.id);
  }

  @Get('invoices')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.CLIENT_PORTAL, PermissionLevel.VIEW)
  findAllInvoices(@Query() query: ListInvoicesQueryDto) {
    return this.invoicesService.findAll(query);
  }

  @Get('invoices/:id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.CLIENT_PORTAL, PermissionLevel.VIEW)
  findOneInvoice(@Param('id') id: string) {
    return this.invoicesService.findOne(id);
  }

  @Delete('invoices/:id')
  @Roles(INVOICE_MANAGE_ROLES)
  @RequireSection(PermissionSection.CLIENT_PORTAL, PermissionLevel.EDIT)
  removeInvoice(@Param('id') id: string, @Session() session: UserSession) {
    return this.invoicesService.remove(id, session.user.id);
  }
}
