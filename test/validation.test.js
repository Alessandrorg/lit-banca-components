import { describe, expect, it } from 'vitest';
import { validateTransfer } from '../src/utils/validation.js';

const accounts = [
  { id: 'nomina', balance: 1000 },
  { id: 'ahorro', balance: 50 },
];

describe('validateTransfer', () => {
  it('acepta una transferencia válida', () => {
    expect(validateTransfer({ origen: 'nomina', destino: 'ahorro', monto: '250.50' }, accounts)).toEqual({});
  });

  it('exige cuentas existentes y distintas', () => {
    expect(validateTransfer({ origen: '', destino: '', monto: '10' }, accounts)).toMatchObject({
      origen: expect.any(String),
      destino: expect.any(String),
    });
    expect(validateTransfer({ origen: 'nomina', destino: 'nomina', monto: '10' }, accounts).destino).toMatch(/distinta/);
  });

  it('rechaza montos inválidos, con más de dos decimales o mayores al saldo', () => {
    for (const monto of ['', '0', '-5', 'abc', '10.999']) {
      expect(validateTransfer({ origen: 'nomina', destino: 'ahorro', monto }, accounts).monto).toBeDefined();
    }
    expect(validateTransfer({ origen: 'ahorro', destino: 'nomina', monto: '60' }, accounts).monto).toMatch(/saldo/);
  });

  it('limita el largo del concepto', () => {
    const errors = validateTransfer({ origen: 'nomina', destino: 'ahorro', monto: '1', concepto: 'x'.repeat(41) }, accounts);
    expect(errors.concepto).toBeDefined();
  });
});
