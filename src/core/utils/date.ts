export function nowIsoTimestamp(): string {
  return new Date().toISOString();
}

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDateOnly(value: string): boolean {
  return DATE_ONLY_REGEX.test(value);
}
