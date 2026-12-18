import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';

interface RecoveryAndExportScreenProps {
  onSetupRecoveryPassphrase: (passphrase: string) => Promise<void>;
  onExportEncryptedVault: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

export function RecoveryAndExportScreen({
  onSetupRecoveryPassphrase,
  onExportEncryptedVault,
  onDeleteAccount,
}: RecoveryAndExportScreenProps) {
  const [passphrase, setPassphrase] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSaveRecovery = async () => {
    setError(null);
    setStatus(null);
    if (passphrase.length < 12) {
      setError('Recovery passphrase must be at least 12 characters.');
      return;
    }
    try {
      await onSetupRecoveryPassphrase(passphrase);
      setPassphrase('');
      setStatus('Encrypted recovery key wrapped and saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Recovery setup failed.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Recovery, Export & Deletion</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Multi-device Recovery</Text>
        <Text style={styles.cardBody}>
          Your vault key is wrapped on-device with your recovery passphrase. The server never sees your passphrase or raw key.
        </Text>
        <TextInput
          accessibilityLabel="Recovery passphrase"
          secureTextEntry
          placeholder="Enter 12+ character recovery passphrase"
          placeholderTextColor={colors.textSecondary}
          value={passphrase}
          onChangeText={setPassphrase}
          style={styles.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Save recovery key"
          style={styles.primaryButton}
          onPress={handleSaveRecovery}
        >
          <Text style={styles.primaryButtonText}>Wrap & Save Recovery Key</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Export Data</Text>
        <Text style={styles.cardBody}>
          Download your encrypted vault backup after re-authentication.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Export my data"
          style={styles.secondaryButton}
          onPress={onExportEncryptedVault}
        >
          <Text style={styles.secondaryButtonText}>Export my data</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Delete Account</Text>
        <Text style={styles.cardBody}>
          Permanently revokes all devices, deletes vault records and encrypted attachments, and schedules backup expiry.
        </Text>
        {!confirmDelete ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete account"
            style={styles.dangerOutline}
            onPress={() => setConfirmDelete(true)}
          >
            <Text style={styles.dangerOutlineText}>Delete account</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Confirm permanent account deletion"
            style={styles.dangerButton}
            onPress={onDeleteAccount}
          >
            <Text style={styles.dangerButtonText}>Confirm Permanent Deletion</Text>
          </Pressable>
        )}
      </View>

      {status ? <Text style={styles.statusText}>{status}</Text> : null}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 16 },
  title: { fontSize: typography.scale.titleLarge, fontWeight: '700', color: colors.textPrimary },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    gap: 10,
  },
  cardTitle: { fontSize: typography.scale.body, fontWeight: '700', color: colors.textPrimary },
  cardBody: { fontSize: typography.scale.small, color: colors.textSecondary, lineHeight: 18 },
  input: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 48,
    fontSize: typography.scale.body,
    color: colors.textPrimary,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: { color: colors.surface, fontWeight: '600', fontSize: typography.scale.body },
  secondaryButton: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
    borderWidth: 1,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: { color: colors.primary, fontWeight: '600', fontSize: typography.scale.body },
  dangerOutline: {
    borderColor: colors.danger,
    borderWidth: 1,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerOutlineText: { color: colors.danger, fontWeight: '600', fontSize: typography.scale.body },
  dangerButton: {
    backgroundColor: colors.danger,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerButtonText: { color: colors.surface, fontWeight: '600', fontSize: typography.scale.body },
  statusText: { color: colors.success, fontWeight: '600', fontSize: typography.scale.caption },
  errorText: { color: colors.danger, fontSize: typography.scale.caption },
});
