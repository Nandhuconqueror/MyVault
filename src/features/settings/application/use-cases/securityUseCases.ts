import { AppContainer } from '@/src/app/container/AppContainer';

import { SettingsRepository } from '../repositories/SettingsRepository';

export const SETTING_APP_LOCK_ENABLED = 'security.appLockEnabled';
export const SETTING_APP_LOCK_TIMEOUT = 'security.appLockTimeoutSeconds';

export type AppLockTimeoutSeconds = 0 | 30 | 60 | 300;

export const APP_LOCK_TIMEOUT_OPTIONS: {
  label: string;
  value: AppLockTimeoutSeconds;
}[] = [
  { label: 'Immediately', value: 0 },
  { label: 'After 30 seconds', value: 30 },
  { label: 'After 1 minute', value: 60 },
  { label: 'After 5 minutes', value: 300 },
];

export interface SecuritySettings {
  appLockEnabled: boolean;
  appLockTimeoutSeconds: AppLockTimeoutSeconds;
}

export function shouldLockOnResume(
  appLockEnabled: boolean,
  backgroundedAtMs: number | null,
  resumedAtMs: number,
  timeoutSeconds: AppLockTimeoutSeconds
): boolean {
  if (!appLockEnabled) {
    return false;
  }
  if (backgroundedAtMs === null) {
    return true;
  }
  const elapsedMs = resumedAtMs - backgroundedAtMs;
  return elapsedMs >= timeoutSeconds * 1000;
}

export async function getSecuritySettings(
  repo: SettingsRepository
): Promise<SecuritySettings> {
  const [enabledRaw, timeoutRaw] = await Promise.all([
    repo.get(SETTING_APP_LOCK_ENABLED),
    repo.get(SETTING_APP_LOCK_TIMEOUT),
  ]);

  const parsedTimeout = Number(timeoutRaw);
  const validTimeout: AppLockTimeoutSeconds =
    parsedTimeout === 30 || parsedTimeout === 60 || parsedTimeout === 300
      ? parsedTimeout
      : 0;

  return {
    appLockEnabled: enabledRaw === 'true',
    appLockTimeoutSeconds: validTimeout,
  };
}

export async function setAppLockEnabled(
  repo: SettingsRepository,
  enabled: boolean
): Promise<void> {
  await repo.set(SETTING_APP_LOCK_ENABLED, enabled ? 'true' : 'false');
}

export async function setAppLockTimeout(
  repo: SettingsRepository,
  timeoutSeconds: AppLockTimeoutSeconds
): Promise<void> {
  await repo.set(SETTING_APP_LOCK_TIMEOUT, String(timeoutSeconds));
}

export async function clearAllLocalData(
  container: Pick<
    AppContainer,
    | 'cards'
    | 'documents'
    | 'payments'
    | 'events'
    | 'reminders'
    | 'settings'
    | 'fileStore'
    | 'notifications'
    | 'keyStore'
  >
): Promise<void> {
  await container.notifications.cancelAllNotifications();
  await container.fileStore.clearAllFiles();
  await container.reminders.deleteAll();
  await container.payments.deleteAll();
  await container.events.deleteAll();
  await container.documents.deleteAll();
  await container.cards.deleteAll();
  await container.settings.clearAll();
  await container.keyStore.clearAllKeys();
}
