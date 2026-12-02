import { describe, expect, it, vi } from 'vitest';
import { ApiError, createBankingApi, withRetry } from '../src/services/banking-api.js';

const api = () => createBankingApi({ latency: 0 });

describe('createBankingApi', () => {
  it('transfiere entre cuentas y actualiza saldos sin errores de redondeo', async () => {
    const bank = api();
    const receipt = await bank.transfer({ origen: 'nomina', destino: 'viaje', monto: 0.1 });
    expect(receipt.folio).toMatch(/^TR-\d+$/);

    const accounts = await bank.getAccounts();
    expect(accounts.find((a) => a.id === 'nomina').balance).toBe(18450.65);
    expect(accounts.find((a) => a.id === 'viaje').balance).toBe(7200.1);

    const movements = await bank.getTransactions('viaje');
    expect(movements[0]).toMatchObject({ amount: 0.1, description: 'Transferencia entre cuentas' });
  });

  it('rechaza transferencias sin saldo suficiente', async () => {
    await expect(api().transfer({ origen: 'viaje', destino: 'ahorro', monto: 999999 })).rejects.toMatchObject({
      code: 'INSUFFICIENT_FUNDS',
    });
  });

  it('rechaza cuentas inexistentes', async () => {
    await expect(api().getTransactions('no-existe')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('cancela la petición con AbortController', async () => {
    const controller = new AbortController();
    const request = createBankingApi({ latency: 50 }).getAccounts({ signal: controller.signal });
    controller.abort();
    await expect(request).rejects.toMatchObject({ code: 'ABORTED' });
  });

  it('simula fallos de red', async () => {
    const flaky = createBankingApi({ latency: 0, failureRate: 1 });
    await expect(flaky.getAccounts()).rejects.toMatchObject({ code: 'NETWORK' });
  });
});

describe('withRetry', () => {
  it('reintenta los errores de red hasta tener éxito', async () => {
    const operation = vi
      .fn()
      .mockRejectedValueOnce(new ApiError('NETWORK', 'sin red'))
      .mockResolvedValueOnce('ok');
    await expect(withRetry(operation, { delay: 0 })).resolves.toBe('ok');
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it('no reintenta errores de negocio', async () => {
    const operation = vi.fn().mockRejectedValue(new ApiError('INSUFFICIENT_FUNDS', 'saldo'));
    await expect(withRetry(operation, { delay: 0 })).rejects.toMatchObject({ code: 'INSUFFICIENT_FUNDS' });
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it('se rinde tras el número máximo de intentos', async () => {
    const operation = vi.fn().mockRejectedValue(new ApiError('NETWORK', 'sin red'));
    await expect(withRetry(operation, { retries: 2, delay: 0 })).rejects.toMatchObject({ code: 'NETWORK' });
    expect(operation).toHaveBeenCalledTimes(3);
  });
});
