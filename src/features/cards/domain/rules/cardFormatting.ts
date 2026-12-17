export function formatMaskedCardNumber(lastFourDigits: string | null): string {
  if (!lastFourDigits) {
    return '•••• ••••';
  }
  return `•••• ${lastFourDigits}`;
}

export function formatCardExpiry(
  month: number | null,
  year: number | null
): string | null {
  if (month === null || year === null) {
    return null;
  }
  const mm = String(month).padStart(2, '0');
  const yy = String(year).slice(-2);
  return `${mm}/${yy}`;
}
