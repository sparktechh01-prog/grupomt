import { ForbiddenException } from '@nestjs/common';

/**
 * `ForbiddenException` com um código de erro estável e legível por máquina
 * (plano de implementação §3.6). `AllExceptionsFilter` já sabe ler `code` e
 * `details` do corpo de qualquer `HttpException` — esta classe só formaliza
 * a forma, para não se escrever `new ForbiddenException({ code, message })`
 * à mão em cada guard com o risco de esquecer um campo.
 *
 * Continua a ser um `ForbiddenException` de facto (`instanceof` funciona),
 * por isso não obriga a reescrever nenhum teste existente.
 *
 * Reservar um código por regra que bloqueia uma operação — não por endpoint.
 * Os códigos de A2-A7 (BAM_REPROVADO_COMPRA_BLOQUEADA, etc.) nascem com o
 * módulo correspondente; os daqui são os da espinha de acesso (A1), já reais.
 */
export class ForbiddenDomainException extends ForbiddenException {
  constructor(
    public readonly code: string,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super({ code, message, ...(details && { details }) });
  }
}
