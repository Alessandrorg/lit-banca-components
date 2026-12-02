import { describe, expect, it } from 'vitest';
import { buildDeepLink, parseDeepLink } from '../src/router/deep-link.js';

describe('parseDeepLink', () => {
  it('lee la ruta y los parámetros permitidos', () => {
    expect(parseDeepLink('#/transferir?origen=nomina&destino=ahorro&monto=500&concepto=Renta')).toEqual({
      route: 'transferir',
      params: { origen: 'nomina', destino: 'ahorro', monto: 500, concepto: 'Renta' },
    });
  });

  it('usa la ruta por defecto si la ruta no existe', () => {
    expect(parseDeepLink('#/admin?x=1')).toEqual({ route: 'cuentas', params: {} });
    expect(parseDeepLink('')).toEqual({ route: 'cuentas', params: {} });
  });

  it('descarta parámetros que la ruta no espera', () => {
    expect(parseDeepLink('#/movimientos?cuenta=ahorro&token=abc').params).toEqual({ cuenta: 'ahorro' });
  });

  it('descarta montos inválidos o negativos', () => {
    expect(parseDeepLink('#/transferir?monto=-20').params).toEqual({});
    expect(parseDeepLink('#/transferir?monto=abc').params).toEqual({});
  });

  it('recorta valores demasiado largos', () => {
    const { params } = parseDeepLink(`#/transferir?concepto=${'a'.repeat(500)}`);
    expect(params.concepto).toHaveLength(140);
  });
});

describe('buildDeepLink', () => {
  it('genera un enlace que se puede volver a leer', () => {
    const link = buildDeepLink('transferir', { origen: 'nomina', monto: 1200, concepto: 'Pago renta' });
    expect(link).toBe('#/transferir?origen=nomina&monto=1200&concepto=Pago+renta');
    expect(parseDeepLink(link).params).toEqual({ origen: 'nomina', monto: 1200, concepto: 'Pago renta' });
  });

  it('omite valores vacíos y parámetros no permitidos', () => {
    expect(buildDeepLink('movimientos', { cuenta: '', otro: 'x' })).toBe('#/movimientos');
  });
});
