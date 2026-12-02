import { buildDeepLink } from '../router/deep-link.js';

/**
 * Asistente virtual por reglas: convierte una petición en lenguaje natural en
 * una intención y, cuando aplica, en un deep link con los datos precargados.
 */
const normalize = (text) =>
  String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const TRANSFER_WORDS = /\b(transf(?:er|ier)\w*|envia\w*|manda\w*|pasa\w*|mueve\w*|deposita\w*)\b/;
const BALANCE_WORDS = /\b(saldo|cuanto tengo|disponible)\b/;
const MOVEMENTS_WORDS = /\b(movimientos?|historial|gastos?|compras?)\b/;
const DESTINATION_PREFIX = /(?:\ba|\bal|\bhacia|\bpara)\s+(?:la\s+|mi\s+|cuenta\s+(?:de\s+)?)*$/;

function parseAmount(text) {
  const match = text.match(/\$?\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?/);
  if (!match) return undefined;
  const amount = Number(`${match[1].replace(/,/g, '')}.${match[2] ?? '0'}`);
  return amount > 0 ? amount : undefined;
}

/** Cuentas mencionadas, en el orden en que aparecen en el texto. */
function findMentions(text, accounts) {
  return accounts
    .map((account) => {
      const positions = account.aliases.map((alias) => text.search(new RegExp(`\\b${alias}\\b`))).filter((i) => i >= 0);
      return positions.length ? { account, index: Math.min(...positions) } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.index - b.index);
}

export function interpret(text, accounts) {
  const query = normalize(text);
  if (!query) return { type: 'empty' };

  const mentions = findMentions(query, accounts);

  if (TRANSFER_WORDS.test(query)) {
    const params = {};
    const amount = parseAmount(query);
    if (amount) params.monto = amount;

    if (mentions.length >= 2) {
      params.origen = mentions[0].account.id;
      params.destino = mentions[1].account.id;
    } else if (mentions.length === 1) {
      const { account, index } = mentions[0];
      const isDestination = DESTINATION_PREFIX.test(query.slice(0, index));
      params[isDestination ? 'destino' : 'origen'] = account.id;
    }
    return { type: 'transfer', params };
  }

  if (BALANCE_WORDS.test(query)) return { type: 'balance', accountId: mentions[0]?.account.id };
  if (MOVEMENTS_WORDS.test(query)) return { type: 'movements', accountId: mentions[0]?.account.id };

  return { type: 'unknown' };
}

export function intentToDeepLink(intent) {
  if (intent.type === 'transfer') return buildDeepLink('transferir', intent.params);
  if (intent.type === 'movements' && intent.accountId) return buildDeepLink('movimientos', { cuenta: intent.accountId });
  return null;
}
