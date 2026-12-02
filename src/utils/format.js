const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const shortDate = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const formatCurrency = (amount) => currency.format(amount);

export const formatDate = (isoDate) => shortDate.format(new Date(`${isoDate}T00:00:00Z`));

/** Muestra solo los últimos 4 dígitos: •••• 1234 */
export const maskAccount = (number) => `•••• ${String(number).slice(-4)}`;
