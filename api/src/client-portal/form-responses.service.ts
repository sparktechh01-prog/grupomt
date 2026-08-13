import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../generated/prisma/client';
import { SubmitFormResponseDto } from './dto/submit-form-response.dto';
import { ListFormResponsesQueryDto } from './dto/list-form-responses-query.dto';

@Injectable()
export class FormResponsesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async submit(clientId: string, dto: SubmitFormResponseDto, userId: string) {
    const form = await this.prisma.dynamicForm.findUnique({
      where: { id: dto.formId },
    });
    if (!form)
      throw new BadRequestException('O formulário seleccionado não existe.');
    if (!form.active)
      throw new BadRequestException(
        'Este formulário já não se encontra activo.',
      );

    if (dto.projectId) {
      const project = await this.prisma.project.findFirst({
        where: { id: dto.projectId, clientId },
      });
      if (!project)
        throw new BadRequestException(
          'O projecto indicado não pertence a este cliente.',
        );
    }

    const response = await this.prisma.formResponse.create({
      data: {
        formId: dto.formId,
        clientId,
        projectId: dto.projectId,
        data: dto.data as never,
      },
    });

    await this.audit.log({
      userId,
      entityType: 'FormResponse',
      entityId: response.id,
      action: AuditAction.CREATE,
      newValues: dto,
    });
    return response;
  }

  async findAll(query: ListFormResponsesQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(query.formId && { formId: query.formId }),
      ...(query.clientId && { clientId: query.clientId }),
      ...(query.projectId && { projectId: query.projectId }),
    };

    const [data, total] = await Promise.all([
      this.prisma.formResponse.findMany({
        where,
        skip,
        take: limit,
        orderBy: { submittedAt: 'desc' },
        include: {
          form: { select: { id: true, name: true } },
          client: { select: { id: true, name: true } },
          project: { select: { id: true, code: true, name: true } },
        },
      }),
      this.prisma.formResponse.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string) {
    const response = await this.prisma.formResponse.findUnique({
      where: { id },
      include: {
        form: { select: { id: true, name: true } },
        client: { select: { id: true, name: true } },
        project: { select: { id: true, code: true, name: true } },
      },
    });
    if (!response)
      throw new NotFoundException(
        `Resposta de formulário '${id}' não encontrada.`,
      );
    return response;
  }

  async listForClient(
    clientId: string,
    query: {
      formId?: string;
      projectId?: string;
      page?: number;
      limit?: number;
    },
  ) {
    return this.findAll({ ...query, clientId });
  }
}
