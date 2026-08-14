import { Prisma } from '../generated/prisma/client';

type DecimalInput = Prisma.Decimal | string | number;

/** valor_total = quantidade_contratada × preço_unitário (§5.2). */
export function calcularValorTotal(
  quantidadeContratada: DecimalInput,
  precoUnitario: DecimalInput,
): Prisma.Decimal {
  return new Prisma.Decimal(quantidadeContratada).mul(precoUnitario);
}

/**
 * percentagem_executada = quantidade_executada ÷ quantidade_contratada × 100
 * (§5.2). Não persistida — ver comentário em ArtigoMapaQuantidades no
 * schema: recalculada em cada leitura para nunca dessincronizar de
 * quantidadeExecutada quando A3 (medições) a actualizar.
 *
 * A validação de criação exige quantidade_contratada > 0 (não faz sentido um
 * artigo contratado a zero), mas esta função continua defensiva perante um
 * chamador que a invoque sem passar por essa validação — ex. um script de
 * importação em lote.
 */
export function calcularPercentagemExecutada(
  quantidadeContratada: DecimalInput,
  quantidadeExecutada: DecimalInput,
): Prisma.Decimal {
  const contratada = new Prisma.Decimal(quantidadeContratada);
  if (contratada.isZero()) return new Prisma.Decimal(0);
  return new Prisma.Decimal(quantidadeExecutada).div(contratada).mul(100);
}

/**
 * quantidade_por_facturar = quantidade_contratada − quantidade_executada
 * (§5.2). Também não persistida, mesma razão.
 */
export function calcularQuantidadePorFacturar(
  quantidadeContratada: DecimalInput,
  quantidadeExecutada: DecimalInput,
): Prisma.Decimal {
  return new Prisma.Decimal(quantidadeContratada).minus(quantidadeExecutada);
}
