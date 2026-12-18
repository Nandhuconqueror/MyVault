import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';

interface VaultSetupScreenProps {
  onCompleteSetup: (passcode: string) => Promise<void>;
}

export function VaultSetupScreen({ onCompleteSetup }: VaultSetupScreenProps) {
  const [passcode, setPasscode] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSetup = async () => {
    if (passcode.length < 6) {
      setError('Passcode must be at least 6 digits.');
      return;
    }
    if (passcode !== confirm) {
      setError('Passcodes do not match.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onCompleteSetup(passcode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize vault.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Secure your vault</Text>
      <Text style={styles.subtitle}>
        MyVault generates a random 256-bit encryption key stored in your device Keychain/Keystore. Set a fallback passcode in case biometrics are unavailable.
      </Text>

      <View style={styles.warningBox}>
        <Text style={styles.warningText}>
          Zero-knowledge notice: If you lose all authorized devices and your recovery material, encrypted vault data cannot be recovered by the server.
        </Text>
      </View>

      <TextInput
        accessibilityLabel="Vault passcode"
        secureTextEntry
        keyboardType="number-pad"
        placeholder="Enter 6+ digit passcode"
        placeholderTextColor={colors.textSecondary}
        value={passcode}
        onChangeText={setPasscode}
        style={styles.input}
      />

      <TextInput
        accessibilityLabel="Confirm vault passcode"
        secureTextEntry
        keyboardType="number-pad"
        placeholder="Confirm passcode"
        placeholderTextColor={colors.textSecondary}
        value={confirm}
        onChangeText={setConfirm}
        style={styles.input}
      />

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Secure my vault"
        disabled={busy}
        style={styles.primaryButton}
        onPress={handleSetup}
      >
        <Text style={styles.primaryButtonText}>Secure my vault</Text>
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
    lineHeight: 20,
  },
  warningBox: {
    backgroundColor: '#FEF7EA',
    borderColor: colors.warning,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  warningText: {
    color: colors.textPrimary,
    fontSize: typography.scale.small,
    lineHeight: 18,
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
});
