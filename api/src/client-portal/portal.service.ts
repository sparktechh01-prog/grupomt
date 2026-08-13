import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { FormResponsesService } from './form-responses.service';
import { InvoicesService } from './invoices.service';
import { SubmitFormResponseDto } from './dto/submit-form-response.dto';
import { InvoiceDocType } from '../generated/prisma/client';

@Injectable()
export class PortalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly formResponsesService: FormResponsesService,
    private readonly invoicesService: InvoicesService,
  ) {}

  async resolveClient(userId: string) {
    const client = await this.prisma.client.findUnique({ where: { userId } });
    if (!client) {
      throw new ForbiddenException(
        'Esta conta não está associada a um cliente.',
      );
    }
    return client;
  }

  async getMyProfile(userId: string) {
    const client = await this.prisma.client.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            avatarUrl: true,
          },
        },
      },
    });
    if (!client) {
      throw new ForbiddenException(
        'Esta conta não está associada a um cliente.',
      );
    }
    return client;
  }

  async getMyProjects(userId: string) {
    const client = await this.resolveClient(userId);
    return this.prisma.project.findMany({
      where: { clientId: client.id },
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        lifecycleStatus: true,
        location: true,
        eventStartDate: true,
        eventEndDate: true,
        photoUrl: true,
        description: true,
        progressPct: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async submitFormResponse(userId: string, dto: SubmitFormResponseDto) {
    const client = await this.resolveClient(userId);
    return this.formResponsesService.submit(client.id, dto, userId);
  }

  async getMyFormResponses(
    userId: string,
    query: {
      formId?: string;
      projectId?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const client = await this.resolveClient(userId);
    return this.formResponsesService.listForClient(client.id, query);
  }

  async getMyInvoices(
    userId: string,
    query: {
      projectId?: string;
      type?: InvoiceDocType;
      page?: number;
      limit?: number;
    },
  ) {
    const client = await this.resolveClient(userId);
    return this.invoicesService.listForClient(client.id, query);
  }

  async getMyPayments(userId: string, query: { projectId?: string }) {
    const client = await this.resolveClient(userId);
    return this.prisma.clientPayment.findMany({
      where: {
        project: { clientId: client.id },
        ...(query.projectId ? { projectId: query.projectId } : {}),
      },
      select: {
        id: true,
        projectId: true,
        amountMzn: true,
        paidAt: true,
        reference: true,
        notes: true,
        proofUrl: true,
        proofFilename: true,
        createdAt: true,
        project: { select: { id: true, code: true, name: true } },
      },
      orderBy: { paidAt: 'desc' },
    });
  }

  async getMyDocuments(userId: string, query: { projectId?: string }) {
    const client = await this.resolveClient(userId);
    return this.prisma.projectDocument.findMany({
      where: {
        project: { clientId: client.id },
        ...(query.projectId ? { projectId: query.projectId } : {}),
      },
      select: {
        id: true,
        projectId: true,
        url: true,
        name: true,
        mimeType: true,
        createdAt: true,
        project: { select: { id: true, code: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
