import React, { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';
import { CardSecretPayload, CardSummary } from '../../domain/cards/CardModels';

interface CardDetailScreenProps {
  card: CardSummary;
  onReauthenticateAndReveal: () => Promise<CardSecretPayload>;
  onArchive: () => Promise<void>;
  onDelete: () => Promise<void>;
  revealDurationMs?: number;
}

export function CardDetailScreen({
  card,
  onReauthenticateAndReveal,
  onArchive,
  onDelete,
  revealDurationMs = 15_000,
}: CardDetailScreenProps) {
  const [revealed, setRevealed] = useState<CardSecretPayload | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!revealed) {
      return;
    }
    const timer = setTimeout(() => setRevealed(null), revealDurationMs);
    return () => clearTimeout(timer);
  }, [revealed, revealDurationMs]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        setRevealed(null);
      }
    });
    return () => sub.remove();
  }, []);

  const handleReveal = async () => {
    setError(null);
    try {
      const secrets = await onReauthenticateAndReveal();
      setRevealed(secrets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Re-authentication failed.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.cardBox}>
        <Text style={styles.issuer}>
          {card.issuer} • {card.network} ({card.cardType})
        </Text>
        <Text style={styles.nickname}>{card.nickname}</Text>
        <Text style={styles.number}>
          {revealed?.cardNumber ? revealed.cardNumber : card.maskedNumber}
        </Text>
        <Text style={styles.expiry}>Expires {card.expiryDisplay}</Text>

        {revealed?.cardholderName ? (
          <Text style={styles.meta}>Cardholder: {revealed.cardholderName}</Text>
        ) : null}
        {revealed?.notes ? <Text style={styles.meta}>Notes: {revealed.notes}</Text> : null}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={revealed ? 'Hide details' : 'Reveal details'}
        style={styles.primaryButton}
        onPress={revealed ? () => setRevealed(null) : handleReveal}
      >
        <Text style={styles.primaryButtonText}>
          {revealed ? 'Hide details' : 'Reveal details'}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Archive card"
        style={styles.secondaryButton}
        onPress={onArchive}
      >
        <Text style={styles.secondaryButtonText}>Archive</Text>
      </Pressable>

      {!confirmDelete ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Delete card"
          style={styles.dangerOutlineButton}
          onPress={() => setConfirmDelete(true)}
        >
          <Text style={styles.dangerText}>Delete card</Text>
        </Pressable>
      ) : (
        <View style={styles.confirmBox}>
          <Text style={styles.confirmText}>
            Permanently delete "{card.nickname}"? This cannot be undone.
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Confirm delete"
            style={styles.dangerButton}
            onPress={onDelete}
          >
            <Text style={styles.dangerButtonText}>Confirm Delete</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20, gap: 14 },
  cardBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 8,
  },
  issuer: { fontSize: typography.scale.small, color: colors.textSecondary, fontWeight: '600' },
  nickname: { fontSize: typography.scale.title, fontWeight: '700', color: colors.textPrimary },
  number: { fontSize: typography.scale.titleLarge, color: colors.primary, fontVariant: ['tabular-nums'] },
  expiry: { fontSize: typography.scale.caption, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  meta: { fontSize: typography.scale.caption, color: colors.textPrimary, marginTop: 4 },
  errorText: { color: colors.danger, fontSize: typography.scale.caption },
  primaryButton: {
    backgroundColor: colors.primary,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: { color: colors.surface, fontSize: typography.scale.body, fontWeight: '600' },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: { color: colors.textPrimary, fontSize: typography.scale.body, fontWeight: '600' },
  dangerOutlineButton: {
    borderColor: colors.danger,
    borderWidth: 1,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerText: { color: colors.danger, fontSize: typography.scale.body, fontWeight: '600' },
  confirmBox: {
    backgroundColor: '#FDECEC',
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    gap: 10,
  },
  confirmText: { color: colors.textPrimary, fontSize: typography.scale.caption },
  dangerButton: {
    backgroundColor: colors.danger,
    minHeight: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerButtonText: { color: colors.surface, fontWeight: '600', fontSize: typography.scale.caption },
});
