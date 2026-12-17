import { SymbolView } from 'expo-symbols';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AppState,
  AppStateStatus,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { logger } from '@/src/core/logging/logger';
import {
  AppLockTimeoutSeconds,
  getSecuritySettings,
  shouldLockOnResume,
} from '@/src/features/settings/application/use-cases/securityUseCases';
import { LoadingState } from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import { useAppContainer } from './AppContainerProvider';

interface AppLockContextValue {
  appLockEnabled: boolean;
  timeoutSeconds: AppLockTimeoutSeconds;
  refreshSecuritySettings: () => Promise<void>;
  lockNow: () => void;
}

const AppLockContext = createContext<AppLockContextValue | null>(null);

interface AppLockProviderProps {
  children: React.ReactNode;
}

export function AppLockProvider({ children }: AppLockProviderProps) {
  const container = useAppContainer();
  const { theme } = useAppTheme();

  const [initialized, setInitialized] = useState(false);
  const [appLockEnabled, setAppLockEnabled] = useState(false);
  const [timeoutSeconds, setTimeoutSeconds] =
    useState<AppLockTimeoutSeconds>(0);
  const [isLocked, setIsLocked] = useState(false);
  const [isPrivacyCoverVisible, setIsPrivacyCoverVisible] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const backgroundedAtRef = useRef<number | null>(null);
  const appStateRef = useRef<AppStateStatus>(
    (AppState.currentState as AppStateStatus | null | undefined) ?? 'active'
  );

  const attemptUnlock = useCallback(async () => {
    setAuthError(null);
    try {
      const success = await container.biometrics.authenticate(
        'Unlock MyVault'
      );
      if (success) {
        setIsLocked(false);
        backgroundedAtRef.current = null;
      } else {
        setAuthError('Authentication was cancelled or failed.');
      }
    } catch {
      logger.warn('Security', 'Biometric authentication failed');
      setAuthError('Unable to verify device authentication.');
    }
  }, [container.biometrics]);

  const refreshSecuritySettings = useCallback(async () => {
    const settings = await getSecuritySettings(container.settings);
    setAppLockEnabled(settings.appLockEnabled);
    setTimeoutSeconds(settings.appLockTimeoutSeconds);
    return settings;
  }, [container.settings]);

  useEffect(() => {
    let active = true;

    getSecuritySettings(container.settings)
      .then((settings) => {
        if (!active) return;
        setAppLockEnabled(settings.appLockEnabled);
        setTimeoutSeconds(settings.appLockTimeoutSeconds);
        if (settings.appLockEnabled) {
          setIsLocked(true);
          void attemptUnlock();
        }
        setInitialized(true);
      })
      .catch(() => {
        if (active) setInitialized(true);
      });

    return () => {
      active = false;
    };
  }, [container.settings, attemptUnlock]);

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        const prevState = appStateRef.current;
        appStateRef.current = nextState;

        if (nextState === 'inactive' || nextState === 'background') {
          if (appLockEnabled) {
            setIsPrivacyCoverVisible(true);
            if (prevState === 'active') {
              backgroundedAtRef.current = Date.now();
            }
          }
          return;
        }

        if (nextState === 'active') {
          setIsPrivacyCoverVisible(false);
          if (
            shouldLockOnResume(
              appLockEnabled,
              backgroundedAtRef.current,
              Date.now(),
              timeoutSeconds
            )
          ) {
            setIsLocked(true);
            void attemptUnlock();
          } else {
            backgroundedAtRef.current = null;
          }
        }
      }
    );

    return () => {
      subscription.remove();
    };
  }, [appLockEnabled, timeoutSeconds, attemptUnlock]);

  const lockNow = useCallback(() => {
    if (appLockEnabled) {
      setIsLocked(true);
    }
  }, [appLockEnabled]);

  const contextValue = useMemo<AppLockContextValue>(
    () => ({
      appLockEnabled,
      timeoutSeconds,
      refreshSecuritySettings: async () => {
        await refreshSecuritySettings();
      },
      lockNow,
    }),
    [appLockEnabled, timeoutSeconds, refreshSecuritySettings, lockNow]
  );

  if (!initialized) {
    return (
      <View
        style={[
          styles.fullScreen,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <LoadingState message="Checking security policy..." />
      </View>
    );
  }

  return (
    <AppLockContext.Provider value={contextValue}>
      {isLocked ? (
        <View
          style={[
            styles.fullScreen,
            {
              backgroundColor: theme.colors.background,
              padding: theme.spacing.xl,
              gap: theme.spacing.md,
            },
          ]}
        >
          <View
            style={[
              styles.lockIcon,
              {
                backgroundColor: theme.colors.primarySoft,
                borderRadius: theme.radius.pill,
              },
            ]}
          >
            <SymbolView
              name={{ ios: 'lock.fill', android: 'lock', web: 'lock' }}
              size={32}
              tintColor={theme.colors.primary}
            />
          </View>
          <Text
            style={[
              theme.typography.title,
              { color: theme.colors.textPrimary },
            ]}
          >
            MyVault Locked
          </Text>
          <Text
            style={[
              theme.typography.body,
              styles.centeredText,
              { color: theme.colors.textSecondary },
            ]}
          >
            Authenticate with Face ID, Touch ID, or device passcode to access your vault.
          </Text>
          {authError ? (
            <Text
              style={[
                theme.typography.caption,
                styles.centeredText,
                { color: theme.colors.danger },
              ]}
            >
              {authError}
            </Text>
          ) : null}
          <Pressable
            onPress={() => {
              void attemptUnlock();
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.unlockButton,
              {
                backgroundColor: theme.colors.primary,
                borderRadius: theme.radius.md,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text
              style={[
                theme.typography.subheading,
                { color: theme.colors.primaryForeground },
              ]}
            >
              Unlock Vault
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.flexOne}>
          {children}
          {isPrivacyCoverVisible ? (
            <View
              style={[
                styles.privacyOverlay,
                { backgroundColor: theme.colors.background },
              ]}
            >
              <SymbolView
                name={{ ios: 'lock.shield.fill', android: 'shield', web: 'shield' }}
                size={44}
                tintColor={theme.colors.primary}
              />
            </View>
          ) : null}
        </View>
      )}
    </AppLockContext.Provider>
  );
}

export function useAppLock(): AppLockContextValue {
  const ctx = useContext(AppLockContext);
  if (!ctx) {
    throw new Error('useAppLock must be used within AppLockProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  fullScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockIcon: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredText: {
    textAlign: 'center',
  },
  unlockButton: {
    paddingHorizontal: 28,
    paddingVertical: 14,
    marginTop: 8,
  },
  privacyOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
});
