import { describe, expect, it } from 'vitest';
import { interpret, intentToDeepLink } from '../src/services/assistant.js';

const accounts = [
  { id: 'nomina', aliases: ['nomina', 'debito'] },
  { id: 'ahorro', aliases: ['ahorro'] },
  { id: 'viaje', aliases: ['viaje', 'meta'] },
];

describe('interpret', () => {
  it('detecta una transferencia con origen, destino y monto', () => {
    expect(interpret('Transfiere $1,500.50 de Nómina a ahorro', accounts)).toEqual({
      type: 'transfer',
      params: { monto: 1500.5, origen: 'nomina', destino: 'ahorro' },
    });
  });

  it('distingue si la única cuenta mencionada es el destino o el origen', () => {
    expect(interpret('manda 200 a viaje', accounts).params).toEqual({ monto: 200, destino: 'viaje' });
    expect(interpret('pasa 200 desde ahorro', accounts).params).toEqual({ monto: 200, origen: 'ahorro' });
  });

  it('reconoce consultas de saldo y movimientos', () => {
    expect(interpret('¿Cuál es mi saldo de ahorro?', accounts)).toEqual({ type: 'balance', accountId: 'ahorro' });
    expect(interpret('ver movimientos de nómina', accounts)).toEqual({ type: 'movements', accountId: 'nomina' });
  });

  it('responde desconocido o vacío cuando no hay intención', () => {
    expect(interpret('hola', accounts).type).toBe('unknown');
    expect(interpret('   ', accounts).type).toBe('empty');
  });
});

describe('intentToDeepLink', () => {
  it('convierte la intención en un deep link con datos precargados', () => {
    const intent = interpret('transfiere 500 de nomina a ahorro', accounts);
    expect(intentToDeepLink(intent)).toBe('#/transferir?origen=nomina&destino=ahorro&monto=500');
  });

  it('no genera enlace para consultas de saldo', () => {
    expect(intentToDeepLink({ type: 'balance', accountId: 'ahorro' })).toBeNull();
  });
});
