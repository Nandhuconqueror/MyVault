import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';
import { DeviceInfo } from '../../domain/auth/types';

interface SecuritySettingsScreenProps {
  devices: DeviceInfo[];
  currentDeviceId?: string | null;
  onRevokeDevice: (deviceId: string) => Promise<void>;
  onOpenRecovery: () => void;
  onOpenExportDelete: () => void;
  onLockVault: () => void;
}

export function SecuritySettingsScreen({
  devices,
  currentDeviceId,
  onRevokeDevice,
  onOpenRecovery,
  onOpenExportDelete,
  onLockVault,
}: SecuritySettingsScreenProps) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Security & Devices</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Lock vault now"
        style={styles.secondaryButton}
        onPress={onLockVault}
      >
        <Text style={styles.secondaryButtonText}>Lock vault now</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Backup and key recovery"
        style={styles.secondaryButton}
        onPress={onOpenRecovery}
      >
        <Text style={styles.secondaryButtonText}>Backup & key recovery</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Export or delete account"
        style={styles.secondaryButton}
        onPress={onOpenExportDelete}
      >
        <Text style={styles.secondaryButtonText}>Export data / Delete account</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Registered Devices</Text>
      {devices.map(d => (
        <View key={d.deviceId} style={styles.deviceCard}>
          <View style={styles.deviceInfo}>
            <Text style={styles.deviceName}>
              {d.deviceName} {d.deviceId === currentDeviceId ? '(This device)' : ''}
            </Text>
            <Text style={styles.deviceMeta}>
              {d.platform} • {d.revokedAt ? 'Revoked' : 'Active'}
            </Text>
          </View>
          {!d.revokedAt ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Revoke ${d.deviceName}`}
              style={styles.revokeButton}
              onPress={() => onRevokeDevice(d.deviceId)}
            >
              <Text style={styles.revokeText}>Revoke</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 12 },
  title: { fontSize: typography.scale.titleLarge, fontWeight: '700', color: colors.textPrimary },
  sectionTitle: { fontSize: typography.scale.body, fontWeight: '700', color: colors.textPrimary, marginTop: 8 },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  secondaryButtonText: { color: colors.primary, fontWeight: '600', fontSize: typography.scale.body },
  deviceCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deviceInfo: { gap: 2 },
  deviceName: { fontSize: typography.scale.caption, fontWeight: '700', color: colors.textPrimary },
  deviceMeta: { fontSize: typography.scale.small, color: colors.textSecondary },
  revokeButton: {
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 36,
    justifyContent: 'center',
  },
  revokeText: { color: colors.danger, fontWeight: '600', fontSize: typography.scale.small },
});
