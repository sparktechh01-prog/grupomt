import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { Roles, Session } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { STAFF_ROLES } from '../users/enums/user-role.enum';
import { RequireSection } from '../access-control/require-section.decorator';
import { UPLOAD_OPTIONS } from '../common/upload.constants';
import { PermissionLevel, PermissionSection } from '../generated/prisma/client';
import { ProposalsService } from './proposals.service';
import { ProposalPdfService } from './proposal-pdf.service';
import { CreateProposalDto } from './dto/create-proposal.dto';
import { CreateDirectProposalDto } from './dto/create-direct-proposal.dto';
import { UpdateProposalDto } from './dto/update-proposal.dto';
import { UpdateProposalTechnicalDto } from './dto/update-proposal-technical.dto';
import { UpdateProposalFinancialDto } from './dto/update-proposal-financial.dto';
import { ReplaceProposalLinesDto } from './dto/replace-proposal-lines.dto';
import { RejectProposalDto } from './dto/reject-proposal.dto';
import { ListProposalsQueryDto } from './dto/list-proposals-query.dto';

const MANAGE_ROLES = STAFF_ROLES;
const APPROVE_ROLES = STAFF_ROLES;
const READ_ROLES = STAFF_ROLES;

@Controller()
export class ProposalsController {
  constructor(
    private readonly proposalsService: ProposalsService,
    private readonly proposalPdfService: ProposalPdfService,
  ) {}

  // ── Criar proposta a partir de um pedido ──────────────────────────────────
  @Post('api/leads/:leadId/proposals')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.EDIT)
  createFromLead(
    @Param('leadId') leadId: string,
    @Body() dto: CreateProposalDto,
    @Session() session: UserSession,
  ) {
    return this.proposalsService.createFromLead(leadId, dto, session.user.id);
  }

  // ── Criar proposta directamente, sem Pedido (regra 3.3) ───────────────────
  @Post('api/proposals')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.EDIT)
  createDirect(
    @Body() dto: CreateDirectProposalDto,
    @Session() session: UserSession,
  ) {
    return this.proposalsService.createDirect(dto, session.user.id);
  }

  @Get('api/proposals')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.VIEW)
  findAll(@Query() query: ListProposalsQueryDto) {
    return this.proposalsService.findAll(query);
  }

  @Get('api/proposals/:id')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.VIEW)
  findOne(@Param('id') id: string) {
    return this.proposalsService.findOne(id);
  }

  @Get('api/proposals/:id/pdf')
  @Roles(READ_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.VIEW)
  async downloadPdf(@Param('id') id: string, @Res() res: Response) {
    const proposal = await this.proposalsService.findOne(id);
    const pdf = await this.proposalPdfService.renderProposalPdf(proposal);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${proposal.code}.pdf"`,
      'Content-Length': pdf.length,
    });
    res.end(pdf);
  }

  @Patch('api/proposals/:id')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.EDIT)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProposalDto,
    @Session() session: UserSession,
  ) {
    return this.proposalsService.update(id, dto, session.user.id);
  }

  @Patch('api/proposals/:id/technical')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.EDIT)
  updateTechnical(
    @Param('id') id: string,
    @Body() dto: UpdateProposalTechnicalDto,
    @Session() session: UserSession,
  ) {
    return this.proposalsService.updateTechnical(id, dto, session.user.id);
  }

  @Patch('api/proposals/:id/financial')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.EDIT)
  updateFinancial(
    @Param('id') id: string,
    @Body() dto: UpdateProposalFinancialDto,
    @Session() session: UserSession,
  ) {
    return this.proposalsService.updateFinancial(id, dto, session.user.id);
  }

  @Put('api/proposals/:id/lines')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.EDIT)
  replaceLines(
    @Param('id') id: string,
    @Body() dto: ReplaceProposalLinesDto,
    @Session() session: UserSession,
  ) {
    return this.proposalsService.replaceLines(id, dto, session.user.id);
  }

  @Post('api/proposals/:id/send')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.EDIT)
  send(@Param('id') id: string, @Session() session: UserSession) {
    return this.proposalsService.send(id, session.user.id);
  }

  @Post('api/proposals/:id/accept')
  @Roles(APPROVE_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.EDIT)
  accept(
    @Param('id') id: string,
    @Session() session: UserSession,
    @Req() req: Request,
  ) {
    return this.proposalsService.accept(id, session.user.id, req.headers);
  }

  @Post('api/proposals/:id/mark-executing')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.EDIT)
  markExecuting(@Param('id') id: string, @Session() session: UserSession) {
    return this.proposalsService.markExecuting(id, session.user.id);
  }

  @Post('api/proposals/:id/reject')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.EDIT)
  reject(
    @Param('id') id: string,
    @Body() dto: RejectProposalDto,
    @Session() session: UserSession,
  ) {
    return this.proposalsService.reject(id, dto, session.user.id);
  }

  // ── Documentos ──────────────────────────────────────────────────────────────

  @Post('api/proposals/:id/attachments')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.EDIT)
  @UseInterceptors(FileInterceptor('file', UPLOAD_OPTIONS))
  addAttachment(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('displayName') displayName: string | undefined,
    @Session() session: UserSession,
  ) {
    return this.proposalsService.addAttachment(
      id,
      file,
      session.user.id,
      displayName,
    );
  }

  @Delete('api/proposals/:id/attachments/:attachmentId')
  @Roles(MANAGE_ROLES)
  @RequireSection(PermissionSection.PROPOSALS, PermissionLevel.EDIT)
  removeAttachment(
    @Param('id') id: string,
    @Param('attachmentId') attachmentId: string,
    @Session() session: UserSession,
  ) {
    return this.proposalsService.removeAttachment(
      id,
      attachmentId,
      session.user.id,
    );
  }
}
