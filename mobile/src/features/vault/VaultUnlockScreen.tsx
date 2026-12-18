import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';

interface VaultUnlockScreenProps {
  onUnlockBiometrics: () => Promise<boolean>;
  onUnlockPasscode: (passcode: string) => Promise<boolean>;
}

export function VaultUnlockScreen({
  onUnlockBiometrics,
  onUnlockPasscode,
}: VaultUnlockScreenProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleBiometric = async () => {
    setError(null);
    try {
      const ok = await onUnlockBiometrics();
      if (!ok) {
        setError('Biometric unlock failed. Use your vault passcode.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unlock failed.');
    }
  };

  const handlePasscode = async () => {
    setError(null);
    try {
      const ok = await onUnlockPasscode(passcode);
      if (!ok) {
        setError('Incorrect passcode.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unlock failed.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Unlock MyVault</Text>
      <Text style={styles.subtitle}>
        Use biometrics or your vault passcode to decrypt your local vault.
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Unlock with biometrics"
        style={styles.secondaryButton}
        onPress={handleBiometric}
      >
        <Text style={styles.secondaryButtonText}>Unlock with Biometrics</Text>
      </Pressable>

      <TextInput
        accessibilityLabel="Vault passcode"
        secureTextEntry
        keyboardType="number-pad"
        placeholder="Enter vault passcode"
        placeholderTextColor={colors.textSecondary}
        value={passcode}
        onChangeText={setPasscode}
        style={styles.input}
      />

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Unlock with passcode"
        style={styles.primaryButton}
        onPress={handlePasscode}
      >
        <Text style={styles.primaryButtonText}>Unlock</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 24,
    justifyContent: 'center',
    gap: 16,
  },
  title: {
    fontSize: typography.scale.titleLarge,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.scale.caption,
    color: colors.textSecondary,
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 48,
    fontSize: typography.scale.body,
    color: colors.textPrimary,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.scale.caption,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: colors.surface,
    fontSize: typography.scale.body,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
    borderWidth: 1,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: typography.scale.body,
    fontWeight: '600',
  },
});
