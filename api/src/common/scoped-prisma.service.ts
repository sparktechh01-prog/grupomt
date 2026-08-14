import { Inject, Injectable, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { PrismaService } from '../prisma.service';
import type { RequestWithCompanyContext } from '../companies/company-context.guard';
import { ForbiddenDomainException } from './domain-exception';
import { ErrorCode } from './error-codes';
import {
  COMPANY_SCOPED_MODELS,
  CREATE_OPERATIONS,
  READ_OPERATIONS,
  UPSERT_OPERATION,
  WRITE_WITH_WHERE_OPERATIONS,
} from './company-scoped-models';

type AnyArgs = Record<string, unknown>;

/**
 * Aplica `companyId` a um objecto de argumentos, recusando se o cliente já
 * tiver enviado um `companyId` diferente. Um pedido que traz `companyId` no
 * corpo é, na melhor das hipóteses, um DTO mal desenhado; na pior, uma
 * tentativa de escrever noutra empresa.
 */
function enforce(
  target: AnyArgs | undefined,
  companyId: string,
  where: string,
): AnyArgs {
  const obj = target ?? {};
  const existing = obj.companyId;
  if (existing !== undefined && existing !== companyId) {
    throw new ForbiddenDomainException(
      ErrorCode.COMPANY_ID_CLIENT_SUPPLIED,
      `companyId não pode ser fornecido pelo cliente (${where}). É resolvido a partir da empresa activa da sessão.`,
      { where },
    );
  }
  return { ...obj, companyId };
}

/**
 * Cliente Prisma com isolamento de empresa aplicado automaticamente
 * (Mapa Funcional §2.3).
 *
 * Porquê aqui e não em cada serviço: um `where: { companyId }` esquecido num
 * único método é uma fuga entre sociedades, e §2.3 é a regra mais importante
 * da especificação. Escrever a regra 200 vezes à mão garante que uma delas
 * falha. Aqui é impossível esquecer — os serviços recebem este cliente e a
 * filtragem acontece por baixo.
 *
 * O `PrismaService` sem âmbito continua disponível para leituras de nível de
 * grupo (§2.3 regra 3: consolidação é só leitura) e para tabelas que não
 * pertencem a nenhuma empresa (User, Papel, ...). Essa utilização é explícita
 * e pesquisável: quem injecta `PrismaService` em vez deste está a dizer que
 * sabe o que faz.
 */
@Injectable({ scope: Scope.REQUEST })
export class ScopedPrismaService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(REQUEST) private readonly request: RequestWithCompanyContext,
  ) {}

  /** Empresa activa da sessão; lança se a rota não resolveu contexto. */
  get companyId(): string {
    const id = this.request.companyContext?.companyId;
    if (!id) {
      throw new ForbiddenDomainException(
        ErrorCode.COMPANY_CONTEXT_NOT_RESOLVED,
        'Contexto de empresa não resolvido — a rota precisa de @RequireCompanyContext().',
      );
    }
    return id;
  }

  /**
   * Cliente Prisma estendido. Cada operação sobre um modelo registado em
   * COMPANY_SCOPED_MODELS leva `companyId` injectado.
   */
  get client() {
    const companyId = this.companyId;

    return this.prisma.$extends({
      query: {
        $allModels: {
          $allOperations({ model, operation, args, query }) {
            if (!model || !COMPANY_SCOPED_MODELS.has(model)) {
              return query(args);
            }

            // `args` chega tipado como a união dos argumentos de todos os
            // modelos, e `query` espera essa mesma união. A extensão opera
            // sobre a forma genérica e converte num único ponto — `next` — em
            // vez de espalhar casts. A segurança de tipos volta no chamador,
            // que usa o cliente Prisma normal.
            const a: AnyArgs = args ?? {};
            const next = (v: AnyArgs) => query(v);

            if (
              READ_OPERATIONS.has(operation) ||
              WRITE_WITH_WHERE_OPERATIONS.has(operation)
            ) {
              return next({
                ...a,
                where: enforce(a.where as AnyArgs, companyId, 'where'),
              });
            }

            if (CREATE_OPERATIONS.has(operation)) {
              // createMany recebe `data` como array.
              if (Array.isArray(a.data)) {
                return next({
                  ...a,
                  data: (a.data as AnyArgs[]).map((d) =>
                    enforce(d, companyId, 'data'),
                  ),
                });
              }
              return next({
                ...a,
                data: enforce(a.data as AnyArgs, companyId, 'data'),
              });
            }

            if (operation === UPSERT_OPERATION) {
              return next({
                ...a,
                where: enforce(a.where as AnyArgs, companyId, 'where'),
                create: enforce(a.create as AnyArgs, companyId, 'create'),
                update: a.update,
              });
            }

            // Operação desconhecida sobre um modelo com âmbito: recusar em vez
            // de deixar passar sem filtro. Se o Prisma acrescentar operações,
            // isto falha de forma visível em vez de abrir uma fuga silenciosa.
            throw new ForbiddenDomainException(
              ErrorCode.SCOPED_OPERATION_UNSUPPORTED,
              `Operação '${operation}' sobre '${model}' não é suportada pelo isolamento de empresa.`,
              { model, operation },
            );
          },
        },
      },
    });
  }
}
