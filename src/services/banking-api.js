/**
 * API bancaria simulada en memoria (datos ficticios). Imita la latencia y los
 * fallos de red de un servicio real para poder probar el manejo de errores.
 */
export class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

const SEED_ACCOUNTS = [
  { id: 'nomina', name: 'Cuenta Nómina', type: 'Débito', number: '4152313400001234', balance: 18450.75, aliases: ['nomina', 'debito'] },
  { id: 'ahorro', name: 'Ahorro', type: 'Ahorro', number: '4152313400005678', balance: 52300, aliases: ['ahorro'] },
  { id: 'viaje', name: 'Meta: Viaje', type: 'Apartado', number: '4152313400009012', balance: 7200, aliases: ['viaje', 'meta', 'apartado'] },
];

const SEED_TRANSACTIONS = [
  { id: 't1', accountId: 'nomina', date: '2026-11-28', description: 'Depósito de nómina', amount: 21500 },
  { id: 't2', accountId: 'nomina', date: '2026-11-27', description: 'Supermercado', amount: -1384.4 },
  { id: 't3', accountId: 'nomina', date: '2026-11-25', description: 'Pago de servicio de internet', amount: -599 },
  { id: 't4', accountId: 'nomina', date: '2026-11-22', description: 'Transferencia a Ahorro', amount: -3000 },
  { id: 't5', accountId: 'ahorro', date: '2026-11-22', description: 'Transferencia desde Cuenta Nómina', amount: 3000 },
  { id: 't6', accountId: 'ahorro', date: '2026-11-01', description: 'Rendimiento mensual', amount: 214.37 },
  { id: 't7', accountId: 'viaje', date: '2026-11-15', description: 'Aportación a la meta', amount: 1200 },
];

const NETWORK_MESSAGE = 'No pudimos conectar con el servidor. Intenta de nuevo.';

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ApiError('ABORTED', 'Solicitud cancelada.'));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new ApiError('ABORTED', 'Solicitud cancelada.'));
      },
      { once: true },
    );
  });
}

const toCents = (amount) => Math.round(amount * 100);

export function createBankingApi({ latency = 300, failureRate = 0, random = Math.random } = {}) {
  const accounts = structuredClone(SEED_ACCOUNTS);
  const transactions = structuredClone(SEED_TRANSACTIONS);
  let folio = 1000;

  async function request(handler, signal) {
    await wait(latency, signal);
    if (random() < failureRate) throw new ApiError('NETWORK', NETWORK_MESSAGE);
    return handler();
  }

  function findAccount(id) {
    const account = accounts.find((item) => item.id === id);
    if (!account) throw new ApiError('NOT_FOUND', 'La cuenta no existe.');
    return account;
  }

  return {
    getAccounts({ signal } = {}) {
      return request(() => structuredClone(accounts), signal);
    },

    getTransactions(accountId, { signal } = {}) {
      return request(() => {
        findAccount(accountId);
        return transactions
          .filter((item) => item.accountId === accountId)
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((item) => ({ ...item }));
      }, signal);
    },

    transfer({ origen, destino, monto, concepto = '' }, { signal } = {}) {
      return request(() => {
        const from = findAccount(origen);
        const to = findAccount(destino);
        const cents = toCents(Number(monto));
        if (from.id === to.id) throw new ApiError('SAME_ACCOUNT', 'Elige cuentas distintas.');
        if (!(cents > 0)) throw new ApiError('INVALID_AMOUNT', 'El monto no es válido.');
        if (cents > toCents(from.balance)) throw new ApiError('INSUFFICIENT_FUNDS', 'Saldo insuficiente.');

        // Se opera en centavos para no acumular errores de punto flotante.
        from.balance = (toCents(from.balance) - cents) / 100;
        to.balance = (toCents(to.balance) + cents) / 100;

        folio += 1;
        const date = new Date().toISOString().slice(0, 10);
        const description = concepto.trim() || 'Transferencia entre cuentas';
        transactions.push(
          { id: `f${folio}-o`, accountId: from.id, date, description, amount: -cents / 100 },
          { id: `f${folio}-d`, accountId: to.id, date, description, amount: cents / 100 },
        );
        return { folio: `TR-${folio}`, date };
      }, signal);
    },
  };
}

/**
 * Reintenta solo los errores de red; los de negocio (saldo, cuenta) se
 * devuelven de inmediato porque repetirlos no cambia el resultado.
 */
export async function withRetry(operation, { retries = 2, delay = 400, signal } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      const retryable = error instanceof ApiError && error.code === 'NETWORK';
      if (!retryable || attempt >= retries) throw error;
      await wait(delay * (attempt + 1), signal);
    }
  }
}
