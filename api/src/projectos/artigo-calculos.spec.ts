jest.mock('../generated/prisma/client', () => ({
  ...jest.requireActual<object>('../generated/prisma/client'),
}));

import {
  calcularPercentagemExecutada,
  calcularQuantidadePorFacturar,
  calcularValorTotal,
} from './artigo-calculos';

describe('calcularValorTotal', () => {
  // Exemplo do próprio documento (§5.2): 2.2.2.1 Barra colectora de terras,
  // quantidade 1,00, preço unitário 3.220,00.
  it('reproduz o exemplo do documento', () => {
    expect(calcularValorTotal('1.000', '3220.0000').toFixed(4)).toBe(
      '3220.0000',
    );
  });

  it('multiplica quantidades fraccionárias sem perder precisão', () => {
    expect(calcularValorTotal('232.570', '15.5000').toFixed(4)).toBe(
      '3604.8350',
    );
  });

  it('aceita number e string igualmente', () => {
    expect(calcularValorTotal(10, 5).toFixed(4)).toBe(
      calcularValorTotal('10', '5').toFixed(4),
    );
  });
});

describe('calcularPercentagemExecutada', () => {
  it('calcula a percentagem simples', () => {
    expect(calcularPercentagemExecutada('100.000', '25.000').toFixed(2)).toBe(
      '25.00',
    );
  });

  // Exemplo do documento (§5.2, caixa de destaque): "se o mapa prevê 232,57
  // sacos de cimento ... e já foram consumidos 210".
  it('reproduz o exemplo do documento (cimento)', () => {
    const pct = calcularPercentagemExecutada('232.570', '210.000');
    expect(pct.toNumber()).toBeCloseTo(90.3, 2);
  });

  it('100% quando executado == contratado', () => {
    expect(calcularPercentagemExecutada('50.000', '50.000').toFixed(2)).toBe(
      '100.00',
    );
  });

  it('0% quando nada foi executado', () => {
    expect(calcularPercentagemExecutada('50.000', '0').toFixed(2)).toBe('0.00');
  });

  it('não lança em divisão por contratada zero — devolve 0', () => {
    expect(() => calcularPercentagemExecutada('0', '10')).not.toThrow();
    expect(calcularPercentagemExecutada('0', '10').toFixed(2)).toBe('0.00');
  });

  it('pode exceder 100% (execução acima do contratado, trabalho a mais)', () => {
    expect(calcularPercentagemExecutada('10.000', '12.000').toFixed(2)).toBe(
      '120.00',
    );
  });
});

describe('calcularQuantidadePorFacturar', () => {
  it('subtrai executada de contratada', () => {
    expect(calcularQuantidadePorFacturar('232.570', '210.000').toFixed(3)).toBe(
      '22.570',
    );
  });

  it('zero quando tudo foi executado', () => {
    expect(calcularQuantidadePorFacturar('50.000', '50.000').toFixed(3)).toBe(
      '0.000',
    );
  });

  it('negativo quando executado excede contratado (permitido — trabalho a mais)', () => {
    expect(calcularQuantidadePorFacturar('10.000', '12.000').toFixed(3)).toBe(
      '-2.000',
    );
  });
});
