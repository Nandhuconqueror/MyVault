const PROHIBITED_FIELD_PATTERNS = [
  /^cvv$/i,
  /^cvc$/i,
  /^cid$/i,
  /atm.?pin/i,
  /upi.?pin/i,
  /^pin$/i,
  /^otp$/i,
  /banking.?password/i,
  /card.?password/i,
];

/**
 * Ensures prohibited authentication secrets (CVV, PIN, OTP, banking passwords)
 * are never accepted into vault payloads or local storage.
 */
export function assertNoProhibitedFields(payload: unknown, path = ''): void {
  if (payload === null || typeof payload !== 'object') {
    return;
  }

  if (Array.isArray(payload)) {
    payload.forEach((item, idx) => assertNoProhibitedFields(item, `${path}[${idx}]`));
    return;
  }

  for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
    if (PROHIBITED_FIELD_PATTERNS.some(re => re.test(key))) {
      throw new Error(`Prohibited security field "${key}" is not allowed in MyVault.`);
    }
    assertNoProhibitedFields(value, path ? `${path}.${key}` : key);
  }
}
