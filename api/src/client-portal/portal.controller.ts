import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Roles, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { UserRole } from '../users/enums/user-role.enum';
import { PortalService } from './portal.service';
import { SubmitFormResponseDto } from './dto/submit-form-response.dto';
import { ListFormResponsesQueryDto } from './dto/list-form-responses-query.dto';
import { ListInvoicesQueryDto } from './dto/list-invoices-query.dto';
import { ListPaymentsQueryDto } from './dto/list-payments-query.dto';
import { ListDocumentsQueryDto } from './dto/list-documents-query.dto';

@Controller('api/portal')
@Roles([UserRole.CLIENT])
export class PortalController {
  constructor(private readonly portalService: PortalService) {}

  @Get('me')
  getMyProfile(@Session() session: UserSession) {
    return this.portalService.getMyProfile(session.user.id);
  }

  @Get('projects')
  getMyProjects(@Session() session: UserSession) {
    return this.portalService.getMyProjects(session.user.id);
  }

  @Post('form-responses')
  submitFormResponse(
    @Body() dto: SubmitFormResponseDto,
    @Session() session: UserSession,
  ) {
    return this.portalService.submitFormResponse(session.user.id, dto);
  }

  @Get('form-responses')
  getMyFormResponses(
    @Query() query: ListFormResponsesQueryDto,
    @Session() session: UserSession,
  ) {
    return this.portalService.getMyFormResponses(session.user.id, query);
  }

  @Get('invoices')
  getMyInvoices(
    @Query() query: ListInvoicesQueryDto,
    @Session() session: UserSession,
  ) {
    return this.portalService.getMyInvoices(session.user.id, query);
  }

  @Get('payments')
  getMyPayments(
    @Query() query: ListPaymentsQueryDto,
    @Session() session: UserSession,
  ) {
    return this.portalService.getMyPayments(session.user.id, query);
  }

  @Get('documents')
  getMyDocuments(
    @Query() query: ListDocumentsQueryDto,
    @Session() session: UserSession,
  ) {
    return this.portalService.getMyDocuments(session.user.id, query);
  }
}
