import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { useAppLock } from '@/src/app/providers/AppLockProvider';
import { reconcileNotifications } from '@/src/features/reminders/application/use-cases/reminderUseCases';
import {
  APP_LOCK_TIMEOUT_OPTIONS,
  AppLockTimeoutSeconds,
  clearAllLocalData,
  setAppLockEnabled,
  setAppLockTimeout,
} from '@/src/features/settings/application/use-cases/securityUseCases';
import { NotificationPermissionState } from '@/src/infrastructure/notifications/NotificationAdapter';
import { Card, ScreenContainer, SectionHeader } from '@/src/shared/components';
import { ThemeMode, useAppTheme } from '@/src/shared/theme';

const THEME_OPTIONS: { label: string; value: ThemeMode; description: string }[] = [
  { label: 'System', value: 'system', description: 'Follow device appearance' },
  { label: 'Light', value: 'light', description: 'Always use light theme' },
  { label: 'Dark', value: 'dark', description: 'Always use dark theme' },
];

export function SettingsScreen() {
  const { theme, mode, resolvedScheme, setMode } = useAppTheme();
  const container = useAppContainer();
  const {
    appLockEnabled,
    timeoutSeconds,
    refreshSecuritySettings,
    lockNow,
  } = useAppLock();
  const [permissionState, setPermissionState] =
    useState<NotificationPermissionState>('undetermined');
  const [isWiping, setIsWiping] = useState(false);

  const handleToggleAppLock = async (nextValue: boolean) => {
    if (nextValue) {
      const available = await container.biometrics.isAvailable();
      if (!available) {
        Alert.alert(
          'Biometrics Unavailable',
          'Set up Face ID, fingerprint, or device passcode in your device settings first.'
        );
        return;
      }
      const verified = await container.biometrics.authenticate(
        'Enable MyVault App Lock'
      );
      if (!verified) {
        return;
      }
    }

    await setAppLockEnabled(container.settings, nextValue);
    await refreshSecuritySettings();
  };

  const handleTimeoutChange = async (nextTimeout: AppLockTimeoutSeconds) => {
    await setAppLockTimeout(container.settings, nextTimeout);
    await refreshSecuritySettings();
  };

  const handleConfirmWipe = () => {
    Alert.alert(
      'Erase All Local Data?',
      'This will permanently delete all cards, documents, encrypted files, payments, events, reminders, and encryption keys from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Final Confirmation',
              'Deleted data cannot be recovered. Are you sure you want to wipe MyVault?',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Erase Everything',
                  style: 'destructive',
                  onPress: async () => {
                    setIsWiping(true);
                    try {
                      await clearAllLocalData(container);
                      await refreshSecuritySettings();
                      Alert.alert(
                        'Vault Cleared',
                        'All local records, encrypted files, and keys have been erased.'
                      );
                    } catch {
                      Alert.alert(
                        'Erase Failed',
                        'Unable to complete full local data deletion.'
                      );
                    } finally {
                      setIsWiping(false);
                    }
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  useEffect(() => {
    let active = true;
    container.notifications
      .getPermissionStatus()
      .then((status) => {
        if (active) setPermissionState(status);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [container.notifications]);

  const handleEnableAndSyncNotifications = async () => {
    const granted = await container.notifications.requestPermission();
    const status = await container.notifications.getPermissionStatus();
    setPermissionState(status);

    if (!granted) {
      Alert.alert(
        'Notifications Disabled',
        'You can enable notifications in your device settings to receive local payment and renewal reminders.'
      );
      return;
    }

    const result = await reconcileNotifications(
      {
        reminders: container.reminders,
        payments: container.payments,
        documents: container.documents,
        events: container.events,
      },
      container.notifications
    );
    Alert.alert(
      'Reminders Synced',
      `Scheduled ${result.scheduledCount} upcoming local reminders.`
    );
  };

  return (
    <ScreenContainer>
      <View>
        <Text style={[theme.typography.title, { color: theme.colors.textPrimary }]}>
          Settings
        </Text>
        <Text
          style={[
            theme.typography.body,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
          ]}
        >
          Appearance, security, and local-only preferences
        </Text>
      </View>

      <SectionHeader title="Appearance" />
      <Card>
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textMuted, marginBottom: theme.spacing.sm },
          ]}
        >
          Active theme: {resolvedScheme === 'dark' ? 'Dark' : 'Light'}
        </Text>
        <View style={[styles.optionsList, { gap: theme.spacing.sm }]}>
          {THEME_OPTIONS.map((option) => {
            const isSelected = mode === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => setMode(option.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.optionRow,
                  {
                    backgroundColor: isSelected
                      ? theme.colors.primarySoft
                      : theme.colors.surfaceElevated,
                    borderColor: isSelected
                      ? theme.colors.primary
                      : theme.colors.border,
                    borderRadius: theme.radius.md,
                    padding: theme.spacing.md,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <View style={styles.optionText}>
                  <Text
                    style={[
                      theme.typography.subheading,
                      { color: theme.colors.textPrimary },
                    ]}
                  >
                    {option.label}
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary, marginTop: 2 },
                    ]}
                  >
                    {option.description}
                  </Text>
                </View>
                <View
                  style={[
                    styles.radioOuter,
                    {
                      borderColor: isSelected
                        ? theme.colors.primary
                        : theme.colors.textMuted,
                    },
                  ]}
                >
                  {isSelected ? (
                    <View
                      style={[
                        styles.radioInner,
                        { backgroundColor: theme.colors.primary },
                      ]}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <SectionHeader title="Security & App Lock" />
      <Card>
        <View style={styles.switchRow}>
          <View style={styles.optionText}>
            <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
              Biometric / Device Lock
            </Text>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary, marginTop: 2 },
              ]}
            >
              Require Face ID, fingerprint, or passcode to open MyVault
            </Text>
          </View>
          <Switch
            value={appLockEnabled}
            onValueChange={(val) => {
              void handleToggleAppLock(val);
            }}
          />
        </View>

        {appLockEnabled ? (
          <View style={{ marginTop: theme.spacing.md, gap: theme.spacing.sm }}>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              Lock Timeout After Backgrounding
            </Text>
            <View style={[styles.timeoutRow, { gap: theme.spacing.xs }]}>
              {APP_LOCK_TIMEOUT_OPTIONS.map((opt) => {
                const selected = timeoutSeconds === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => {
                      void handleTimeoutChange(opt.value);
                    }}
                    style={[
                      styles.timeoutChip,
                      {
                        backgroundColor: selected
                          ? theme.colors.primarySoft
                          : theme.colors.surfaceElevated,
                        borderColor: selected
                          ? theme.colors.primary
                          : theme.colors.border,
                        borderRadius: theme.radius.pill,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        theme.typography.caption,
                        {
                          color: selected
                            ? theme.colors.primary
                            : theme.colors.textSecondary,
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              onPress={lockNow}
              style={[
                styles.syncButton,
                {
                  backgroundColor: theme.colors.surfaceElevated,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={[theme.typography.subheading, { color: theme.colors.primary }]}>
                Lock Vault Now
              </Text>
            </Pressable>
          </View>
        ) : null}
      </Card>

      <SectionHeader title="Notifications" />
      <Card>
        <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
          Local Reminder Engine
        </Text>
        <Text
          style={[
            theme.typography.body,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
          ]}
        >
          Status: {permissionState === 'granted' ? 'Enabled' : 'Not Enabled'}. Notifications use generic privacy-safe text and never disclose card or ID details.
        </Text>
        <Pressable
          onPress={() => {
            void handleEnableAndSyncNotifications();
          }}
          style={[
            styles.syncButton,
            {
              backgroundColor: theme.colors.primarySoft,
              borderRadius: theme.radius.md,
              marginTop: theme.spacing.sm,
            },
          ]}
        >
          <Text style={[theme.typography.subheading, { color: theme.colors.primary }]}>
            {permissionState === 'granted'
              ? 'Re-sync Scheduled Reminders'
              : 'Enable Local Notifications'}
          </Text>
        </Pressable>
      </Card>

      <SectionHeader title="Privacy & Storage" />
      <Card>
        <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
          Local-Only Architecture
        </Text>
        <Text
          style={[
            theme.typography.body,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
          ]}
        >
          MyVault stores all records locally on your device with no backend, cloud sync, or analytics. Encryption keys stay in Keychain/Keystore and are not migrated across unencrypted backups.
        </Text>
        <Pressable
          onPress={handleConfirmWipe}
          disabled={isWiping}
          style={[
            styles.wipeButton,
            {
              borderColor: theme.colors.danger,
              borderRadius: theme.radius.md,
              marginTop: theme.spacing.md,
              opacity: isWiping ? 0.6 : 1,
            },
          ]}
        >
          <Text style={[theme.typography.subheading, { color: theme.colors.danger }]}>
            {isWiping ? 'Erasing All Data...' : 'Clear All Local Data'}
          </Text>
        </Pressable>
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  optionsList: {
    flexDirection: 'column',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  optionText: {
    flex: 1,
    marginRight: 12,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  syncButton: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeoutRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  timeoutChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
  },
  wipeButton: {
    alignItems: 'center',
    paddingVertical: 12,
    borderWidth: 1,
  },
});
