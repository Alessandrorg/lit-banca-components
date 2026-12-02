export const MAX_CONCEPT_LENGTH = 40;

/** Devuelve un objeto { campo: mensaje }; vacío si la transferencia es válida. */
export function validateTransfer({ origen, destino, monto, concepto = '' }, accounts) {
  const errors = {};
  const from = accounts.find((account) => account.id === origen);

  if (!from) errors.origen = 'Selecciona la cuenta de origen.';

  if (!accounts.some((account) => account.id === destino)) {
    errors.destino = 'Selecciona la cuenta de destino.';
  } else if (destino === origen) {
    errors.destino = 'La cuenta de destino debe ser distinta a la de origen.';
  }

  const rawAmount = String(monto ?? '').trim();
  const amount = Number(rawAmount);
  if (!/^\d+(\.\d{1,2})?$/.test(rawAmount) || amount <= 0) {
    errors.monto = 'Ingresa un monto mayor a cero con máximo dos decimales.';
  } else if (from && amount > from.balance) {
    errors.monto = 'El monto supera el saldo disponible.';
  }

  if (concepto.length > MAX_CONCEPT_LENGTH) {
    errors.concepto = `El concepto admite hasta ${MAX_CONCEPT_LENGTH} caracteres.`;
  }

  return errors;
}
