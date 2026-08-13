import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type {
  CompanyContext,
  RequestWithCompanyContext,
} from './company-context.guard';

/**
 * Só devolve um valor útil em rotas decoradas com @RequireCompanyContext()
 * (o guard correspondente é quem preenche request.companyContext). Fora
 * dessas rotas devolve undefined.
 */
export const ActiveCompany = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): CompanyContext | undefined => {
    const request = ctx.switchToHttp().getRequest<RequestWithCompanyContext>();
    return request.companyContext;
  },
);
