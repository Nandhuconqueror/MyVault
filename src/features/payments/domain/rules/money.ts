const AMOUNT_REGEX = /^\d+(?:\.\d{1,2})?$/;

/**
 * Parses a decimal rupee string (e.g. "19.99") into integer paise (1999)
 * without floating-point arithmetic.
 */
export function parseRupeesToPaise(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return null;
  }
  if (!AMOUNT_REGEX.test(trimmed)) {
    throw new Error('Invalid amount format');
  }

  const [wholePart, fracPart = ''] = trimmed.split('.');
  const paddedFrac = (fracPart + '00').slice(0, 2);
  return Number(wholePart) * 100 + Number(paddedFrac);
}

/**
 * Formats integer paise into a currency string without floating-point division.
 */
export function formatPaiseToRupees(
  amountMinor: number | null,
  currency = 'INR'
): string {
  if (amountMinor === null) {
    return 'Amount unset';
  }

  const sign = amountMinor < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(amountMinor));
  const whole = Math.trunc(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  const symbol = currency === 'INR' ? '₹' : `${currency} `;

  return `${sign}${symbol}${whole}.${frac}`;
}
