import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';
import { CardInput, CardNetwork, CardType, validateCardInput } from '../../domain/cards/CardModels';

interface CardFormScreenProps {
  initial?: Partial<CardInput>;
  onSave: (input: CardInput) => Promise<void>;
  onCancel: () => void;
}

const NETWORKS: CardNetwork[] = ['Visa', 'Mastercard', 'RuPay', 'Amex', 'Other'];

export function CardFormScreen({ initial, onSave, onCancel }: CardFormScreenProps) {
  const [cardType, setCardType] = useState<CardType>(initial?.cardType ?? 'Credit');
  const [nickname, setNickname] = useState(initial?.nickname ?? '');
  const [issuer, setIssuer] = useState(initial?.issuer ?? '');
  const [network, setNetwork] = useState<CardNetwork>(initial?.network ?? 'Visa');
  const [lastFour, setLastFour] = useState(initial?.lastFour ?? '');
  const [expiryMonth, setExpiryMonth] = useState(initial?.expiryMonth ? String(initial.expiryMonth) : '');
  const [expiryYear, setExpiryYear] = useState(initial?.expiryYear ? String(initial.expiryYear) : '');
  const [cardholderName, setCardholderName] = useState(initial?.cardholderName ?? '');
  const [cardNumber, setCardNumber] = useState(initial?.cardNumber ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setError(null);
    const input: CardInput = {
      cardType,
      nickname,
      issuer,
      network,
      lastFour,
      expiryMonth: Number(expiryMonth),
      expiryYear: Number(expiryYear),
      cardholderName: cardholderName || undefined,
      cardNumber: cardNumber || undefined,
      notes: notes || undefined,
    };

    try {
      validateCardInput(input);
      setSaving(true);
      await onSave(input);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save card.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{initial ? 'Edit Card' : 'Add Card'}</Text>

      <View style={styles.warningBanner}>
        <Text style={styles.warningText}>
          Security reminder: Do not enter CVV/CVC, ATM PIN, UPI PIN or OTP.
        </Text>
      </View>

      <View style={styles.row}>
        {(['Credit', 'Debit'] as CardType[]).map(t => (
          <Pressable
            key={t}
            accessibilityRole="button"
            style={[styles.chip, cardType === t && styles.chipActive]}
            onPress={() => setCardType(t)}
          >
            <Text style={[styles.chipText, cardType === t && styles.chipTextActive]}>{t}</Text>
          </Pressable>
        ))}
      </View>

      <TextInput
        accessibilityLabel="Card nickname"
        placeholder="Nickname (e.g. Travel Rewards)"
        placeholderTextColor={colors.textSecondary}
        value={nickname}
        onChangeText={setNickname}
        style={styles.input}
      />

      <TextInput
        accessibilityLabel="Issuer"
        placeholder="Issuer (e.g. HDFC Bank)"
        placeholderTextColor={colors.textSecondary}
        value={issuer}
        onChangeText={setIssuer}
        style={styles.input}
      />

      <View style={styles.row}>
        {NETWORKS.map(n => (
          <Pressable
            key={n}
            accessibilityRole="button"
            style={[styles.chip, network === n && styles.chipActive]}
            onPress={() => setNetwork(n)}
          >
            <Text style={[styles.chipText, network === n && styles.chipTextActive]}>{n}</Text>
          </Pressable>
        ))}
      </View>

      <TextInput
        accessibilityLabel="Last four digits"
        keyboardType="number-pad"
        maxLength={4}
        placeholder="Last 4 digits (e.g. 4242)"
        placeholderTextColor={colors.textSecondary}
        value={lastFour}
        onChangeText={setLastFour}
        style={styles.input}
      />

      <View style={styles.row}>
        <TextInput
          accessibilityLabel="Expiry month"
          keyboardType="number-pad"
          maxLength={2}
          placeholder="MM"
          placeholderTextColor={colors.textSecondary}
          value={expiryMonth}
          onChangeText={setExpiryMonth}
          style={[styles.input, styles.halfInput]}
        />
        <TextInput
          accessibilityLabel="Expiry year"
          keyboardType="number-pad"
          maxLength={4}
          placeholder="YYYY"
          placeholderTextColor={colors.textSecondary}
          value={expiryYear}
          onChangeText={setExpiryYear}
          style={[styles.input, styles.halfInput]}
        />
      </View>

      <TextInput
        accessibilityLabel="Cardholder name (optional)"
        placeholder="Cardholder name (optional)"
        placeholderTextColor={colors.textSecondary}
        value={cardholderName}
        onChangeText={setCardholderName}
        style={styles.input}
      />

      <TextInput
        accessibilityLabel="Card number (optional, encrypted)"
        keyboardType="number-pad"
        placeholder="Full card number (optional, encrypted)"
        placeholderTextColor={colors.textSecondary}
        value={cardNumber}
        onChangeText={setCardNumber}
        style={styles.input}
      />

      <TextInput
        accessibilityLabel="Notes (optional)"
        placeholder="Notes (optional)"
        placeholderTextColor={colors.textSecondary}
        value={notes}
        onChangeText={setNotes}
        multiline
        style={[styles.input, styles.notesInput]}
      />

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Save securely"
        disabled={saving}
        style={styles.primaryButton}
        onPress={handleSave}
      >
        <Text style={styles.primaryButtonText}>{saving ? 'Encrypting...' : 'Save securely'}</Text>
      </Pressable>

      <Pressable accessibilityRole="button" style={styles.cancelButton} onPress={onCancel}>
        <Text style={styles.cancelButtonText}>Cancel</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 12 },
  title: { fontSize: typography.scale.titleLarge, fontWeight: '700', color: colors.textPrimary },
  warningBanner: {
    backgroundColor: '#FEF7EA',
    borderColor: colors.warning,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  warningText: { color: colors.textPrimary, fontSize: typography.scale.small, fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: 8,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { color: colors.textSecondary, fontSize: typography.scale.caption },
  chipTextActive: { color: colors.primary, fontWeight: '600' },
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
  halfInput: { flex: 1 },
  notesInput: { minHeight: 80, paddingTop: 12, textAlignVertical: 'top' },
  errorText: { color: colors.danger, fontSize: typography.scale.caption },
  primaryButton: {
    backgroundColor: colors.primary,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryButtonText: { color: colors.surface, fontSize: typography.scale.body, fontWeight: '600' },
  cancelButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  cancelButtonText: { color: colors.textSecondary, fontSize: typography.scale.caption },
});
