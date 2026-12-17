/**
 * Privacy-safe application logger.
 * Never pass personal data, card details, government IDs, or decrypted payloads.
 */
export const logger = {
  info(scope: string, message: string): void {
    if (__DEV__) {
      console.info(`[MyVault:${scope}] ${message}`);
    }
  },
  warn(scope: string, message: string): void {
    if (__DEV__) {
      console.warn(`[MyVault:${scope}] ${message}`);
    }
  },
  error(scope: string, message: string, errorCode?: string): void {
    const suffix = errorCode ? ` (${errorCode})` : '';
    console.error(`[MyVault:${scope}] ${message}${suffix}`);
  },
};
