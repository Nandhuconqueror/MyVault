import { zodResolver } from '@hookform/resolvers/zod';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAppTheme } from '@/src/shared/theme';

import {
  cardFormSchema,
  CardFormValues,
} from '../../application/validation/cardSchema';
import { Card, CreateCardInput } from '../../domain/entities/Card';

interface CardFormProps {
  initialCard?: Card;
  submitLabel: string;
  isSubmitting?: boolean;
  onSubmit: (input: CreateCardInput) => Promise<void>;
}

function toOptionalInt(value: string): number | null {
  return value.trim() === '' ? null : Number(value.trim());
}

function toOptionalText(value?: string): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

export function CardForm({
  initialCard,
  submitLabel,
  isSubmitting = false,
  onSubmit,
}: CardFormProps) {
  const { theme } = useAppTheme();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CardFormValues>({
    resolver: zodResolver(cardFormSchema),
    defaultValues: {
      cardName: initialCard?.cardName ?? '',
      bankName: initialCard?.bankName ?? '',
      cardType: initialCard?.cardType ?? 'credit',
      network: initialCard?.network ?? '',
      lastFourDigits: initialCard?.lastFourDigits ?? '',
      expiryMonth:
        initialCard?.expiryMonth != null ? String(initialCard.expiryMonth) : '',
      expiryYear:
        initialCard?.expiryYear != null ? String(initialCard.expiryYear) : '',
      billingDay:
        initialCard?.billingDay != null ? String(initialCard.billingDay) : '',
      dueDay: initialCard?.dueDay != null ? String(initialCard.dueDay) : '',
      notes: initialCard?.notes ?? '',
    },
  });

  const handleValidSubmit = async (values: CardFormValues) => {
    await onSubmit({
      cardName: values.cardName.trim(),
      bankName: toOptionalText(values.bankName),
      cardType: values.cardType,
      network: toOptionalText(values.network),
      lastFourDigits: toOptionalText(values.lastFourDigits),
      expiryMonth: toOptionalInt(values.expiryMonth),
      expiryYear: toOptionalInt(values.expiryYear),
      billingDay: toOptionalInt(values.billingDay),
      dueDay: toOptionalInt(values.dueDay),
      notes: toOptionalText(values.notes),
    });
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      color: theme.colors.textPrimary,
      borderRadius: theme.radius.md,
    },
  ];

  return (
    <View style={[styles.form, { gap: theme.spacing.md }]}>
      <View style={styles.field}>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          Card Nickname *
        </Text>
        <Controller
          control={control}
          name="cardName"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={inputStyle}
              placeholder="e.g. Primary Cashback Card"
              placeholderTextColor={theme.colors.textMuted}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.cardName ? (
          <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
            {errors.cardName.message}
          </Text>
        ) : null}
      </View>

      <View style={styles.field}>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          Card Type *
        </Text>
        <Controller
          control={control}
          name="cardType"
          render={({ field: { onChange, value } }) => (
            <View style={[styles.segmentRow, { gap: theme.spacing.sm }]}>
              {(['credit', 'debit'] as const).map((type) => {
                const selected = value === type;
                return (
                  <Pressable
                    key={type}
                    onPress={() => onChange(type)}
                    accessibilityRole="button"
                    style={[
                      styles.segmentButton,
                      {
                        backgroundColor: selected
                          ? theme.colors.primarySoft
                          : theme.colors.surface,
                        borderColor: selected
                          ? theme.colors.primary
                          : theme.colors.border,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        theme.typography.subheading,
                        {
                          color: selected
                            ? theme.colors.primary
                            : theme.colors.textSecondary,
                        },
                      ]}
                    >
                      {type === 'credit' ? 'Credit' : 'Debit'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
      </View>

      <View style={[styles.row, { gap: theme.spacing.sm }]}>
        <View style={[styles.field, styles.half]}>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Bank / Issuer
          </Text>
          <Controller
            control={control}
            name="bankName"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={inputStyle}
                placeholder="e.g. HDFC Bank"
                placeholderTextColor={theme.colors.textMuted}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value ?? ''}
              />
            )}
          />
        </View>

        <View style={[styles.field, styles.half]}>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Network
          </Text>
          <Controller
            control={control}
            name="network"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={inputStyle}
                placeholder="Visa, RuPay..."
                placeholderTextColor={theme.colors.textMuted}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value ?? ''}
              />
            )}
          />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          Last 4 Digits (Optional — never enter full card number or CVV)
        </Text>
        <Controller
          control={control}
          name="lastFourDigits"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={inputStyle}
              placeholder="1234"
              placeholderTextColor={theme.colors.textMuted}
              keyboardType="number-pad"
              maxLength={4}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.lastFourDigits ? (
          <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
            {errors.lastFourDigits.message}
          </Text>
        ) : null}
      </View>

      <View style={[styles.row, { gap: theme.spacing.sm }]}>
        <View style={[styles.field, styles.half]}>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Expiry Month (1-12)
          </Text>
          <Controller
            control={control}
            name="expiryMonth"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={inputStyle}
                placeholder="MM"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="number-pad"
                maxLength={2}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.expiryMonth ? (
            <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
              {errors.expiryMonth.message}
            </Text>
          ) : null}
        </View>

        <View style={[styles.field, styles.half]}>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Expiry Year (YYYY)
          </Text>
          <Controller
            control={control}
            name="expiryYear"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={inputStyle}
                placeholder="2028"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="number-pad"
                maxLength={4}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.expiryYear ? (
            <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
              {errors.expiryYear.message}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={[styles.row, { gap: theme.spacing.sm }]}>
        <View style={[styles.field, styles.half]}>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Billing Day (1-31)
          </Text>
          <Controller
            control={control}
            name="billingDay"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={inputStyle}
                placeholder="5"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="number-pad"
                maxLength={2}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.billingDay ? (
            <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
              {errors.billingDay.message}
            </Text>
          ) : null}
        </View>

        <View style={[styles.field, styles.half]}>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Payment Due Day (1-31)
          </Text>
          <Controller
            control={control}
            name="dueDay"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={inputStyle}
                placeholder="25"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="number-pad"
                maxLength={2}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.dueDay ? (
            <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
              {errors.dueDay.message}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          Notes
        </Text>
        <Controller
          control={control}
          name="notes"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[...inputStyle, styles.notesInput]}
              placeholder="Optional notes (never store PIN, CVV, or passwords)"
              placeholderTextColor={theme.colors.textMuted}
              multiline
              numberOfLines={3}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value ?? ''}
            />
          )}
        />
      </View>

      <Pressable
        onPress={() => {
          void handleSubmit(handleValidSubmit)();
        }}
        disabled={isSubmitting}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.submitButton,
          {
            backgroundColor: theme.colors.primary,
            borderRadius: theme.radius.md,
            opacity: isSubmitting || pressed ? 0.75 : 1,
          },
        ]}
      >
        <Text
          style={[
            theme.typography.subheading,
            { color: theme.colors.primaryForeground },
          ]}
        >
          {isSubmitting ? 'Encrypting & Saving...' : submitLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    flexDirection: 'column',
  },
  field: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
  },
  half: {
    flex: 1,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  notesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  segmentRow: {
    flexDirection: 'row',
  },
  segmentButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderWidth: 1,
  },
  submitButton: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 4,
  },
});
