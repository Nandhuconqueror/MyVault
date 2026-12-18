import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';

interface NotificationSettingsScreenProps {
  permissionGranted: boolean;
  initialPaymentEnabled: boolean;
  initialCalendarEnabled: boolean;
  onSave: (prefs: { paymentRemindersEnabled: boolean; calendarRemindersEnabled: boolean }) => Promise<void>;
  onOpenOsSettings?: () => void;
}

export function NotificationSettingsScreen({
  permissionGranted,
  initialPaymentEnabled,
  initialCalendarEnabled,
  onSave,
  onOpenOsSettings,
}: NotificationSettingsScreenProps) {
  const [paymentEnabled, setPaymentEnabled] = useState(initialPaymentEnabled);
  const [calendarEnabled, setCalendarEnabled] = useState(initialCalendarEnabled);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Notification Settings</Text>

      {!permissionGranted ? (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>
            OS notification permission is currently disabled. In-app reminders remain active.
          </Text>
          {onOpenOsSettings ? (
            <Pressable accessibilityRole="button" onPress={onOpenOsSettings}>
              <Text style={styles.linkText}>Open device settings</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.row}>
        <Text style={styles.label}>Payment reminders</Text>
        <Switch value={paymentEnabled} onValueChange={setPaymentEnabled} />
      </View>

      <View style={styles.row}>
        <Text style={styles.label}>Birthday & calendar reminders</Text>
        <Switch value={calendarEnabled} onValueChange={setCalendarEnabled} />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Save notification settings"
        style={styles.primaryButton}
        onPress={() => onSave({ paymentRemindersEnabled: paymentEnabled, calendarRemindersEnabled: calendarEnabled })}
      >
        <Text style={styles.primaryButtonText}>Save</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20, gap: 16 },
  title: { fontSize: typography.scale.titleLarge, fontWeight: '700', color: colors.textPrimary },
  warningBox: {
    backgroundColor: '#FEF7EA',
    borderColor: colors.warning,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    gap: 6,
  },
  warningText: { fontSize: typography.scale.small, color: colors.textPrimary },
  linkText: { fontSize: typography.scale.caption, color: colors.primary, fontWeight: '600' },
  row: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: { fontSize: typography.scale.body, color: colors.textPrimary },
  primaryButton: {
    backgroundColor: colors.primary,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: { color: colors.surface, fontWeight: '600', fontSize: typography.scale.body },
});
