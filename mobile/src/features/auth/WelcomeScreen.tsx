import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

export function WelcomeScreen({ onGetStarted }: WelcomeScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>MyVault</Text>
        <Text style={styles.subtitle}>
          A calm, encrypted personal organizer for your identity documents, payment-card references, bills, and special dates.
        </Text>

        <View style={styles.noticeCard}>
          <Text style={styles.noticeHeading}>Privacy & Security Promise</Text>
          <Text style={styles.noticeBody}>
            Sensitive fields and attached files are encrypted on your device before sync. MyVault never collects or stores CVV, ATM/UPI PINs, OTPs, or banking passwords.
          </Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Get started"
        style={styles.primaryButton}
        onPress={onGetStarted}
      >
        <Text style={styles.primaryButtonText}>Get started</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 24,
    justifyContent: 'space-between',
  },
  content: {
    marginTop: 48,
    gap: 16,
  },
  title: {
    fontSize: typography.scale.display,
    fontWeight: '700',
    color: colors.primary,
  },
  subtitle: {
    fontSize: typography.scale.body,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  noticeCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 12,
    gap: 8,
  },
  noticeHeading: {
    fontSize: typography.scale.body,
    fontWeight: '600',
    color: colors.primary,
  },
  noticeBody: {
    fontSize: typography.scale.caption,
    color: colors.textPrimary,
    lineHeight: 20,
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
