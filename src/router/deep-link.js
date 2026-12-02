/**
 * Deep links de la app en el hash de la URL, por ejemplo:
 *   #/transferir?origen=nomina&destino=ahorro&monto=500&concepto=Renta
 *
 * Solo se aceptan rutas y parámetros conocidos: un enlace externo no puede
 * inyectar campos que la vista no espera.
 */
export const ROUTES = Object.freeze(['cuentas', 'movimientos', 'transferir', 'asistente']);

const DEFAULT_ROUTE = 'cuentas';
const MAX_PARAM_LENGTH = 140;

const ALLOWED_PARAMS = Object.freeze({
  cuentas: [],
  movimientos: ['cuenta'],
  transferir: ['origen', 'destino', 'monto', 'concepto'],
  asistente: ['q'],
});

export function parseDeepLink(hash) {
  const raw = String(hash ?? '').replace(/^#\/?/, '');
  const [path, query = ''] = raw.split('?');
  const route = ROUTES.includes(path) ? path : DEFAULT_ROUTE;
  const search = new URLSearchParams(query);

  const params = {};
  for (const key of ALLOWED_PARAMS[route]) {
    const value = search.get(key)?.trim();
    if (value) params[key] = value.slice(0, MAX_PARAM_LENGTH);
  }

  if ('monto' in params) {
    const amount = Number(params.monto);
    if (Number.isFinite(amount) && amount > 0) params.monto = amount;
    else delete params.monto;
  }

  return { route, params };
}

export function buildDeepLink(route, params = {}) {
  const safeRoute = ROUTES.includes(route) ? route : DEFAULT_ROUTE;
  const search = new URLSearchParams();
  for (const key of ALLOWED_PARAMS[safeRoute]) {
    const value = params[key];
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const query = search.toString();
  return `#/${safeRoute}${query ? `?${query}` : ''}`;
}
