import { zodResolver } from '@hookform/resolvers/zod';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAppTheme } from '@/src/shared/theme';

import {
  paymentFormSchema,
  PaymentFormValues,
} from '../../application/validation/paymentSchema';
import {
  CreatePaymentInput,
  Payment,
  PaymentRecurrence,
} from '../../domain/entities/Payment';
import { parseRupeesToPaise } from '../../domain/rules/money';
import { PAYMENT_CATEGORIES } from '../../domain/rules/paymentRecurrence';

interface PaymentFormProps {
  initialPayment?: Payment;
  submitLabel: string;
  isSubmitting?: boolean;
  onSubmit: (input: CreatePaymentInput) => Promise<void>;
}

const RECURRENCE_OPTIONS: { label: string; value: PaymentRecurrence }[] = [
  { label: 'One-Time', value: 'none' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
  { label: 'Quarterly', value: 'quarterly' },
  { label: 'Yearly', value: 'yearly' },
];

function formatMinorForInput(amountMinor: number | null): string {
  if (amountMinor === null) return '';
  const abs = Math.abs(Math.trunc(amountMinor));
  const whole = Math.trunc(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${whole}.${frac}`;
}

function toOptionalText(value?: string): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

export function PaymentForm({
  initialPayment,
  submitLabel,
  isSubmitting = false,
  onSubmit,
}: PaymentFormProps) {
  const { theme } = useAppTheme();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: {
      title: initialPayment?.title ?? '',
      category: initialPayment?.category ?? 'credit_card',
      payee: initialPayment?.payee ?? '',
      amountRupees: formatMinorForInput(initialPayment?.amountMinor ?? null),
      dueDate: initialPayment?.dueDate ?? '',
      recurrence: initialPayment?.recurrence ?? 'none',
      notes: initialPayment?.notes ?? '',
    },
  });

  const handleValidSubmit = async (values: PaymentFormValues) => {
    await onSubmit({
      title: values.title.trim(),
      category: values.category,
      payee: toOptionalText(values.payee),
      amountMinor: parseRupeesToPaise(values.amountRupees),
      currency: initialPayment?.currency ?? 'INR',
      dueDate: values.dueDate.trim(),
      recurrence: values.recurrence,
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
          Payment Title *
        </Text>
        <Controller
          control={control}
          name="title"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={inputStyle}
              placeholder="e.g. Home Electricity Bill"
              placeholderTextColor={theme.colors.textMuted}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.title ? (
          <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
            {errors.title.message}
          </Text>
        ) : null}
      </View>

      <View style={styles.field}>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          Category *
        </Text>
        <Controller
          control={control}
          name="category"
          render={({ field: { onChange, value } }) => (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: theme.spacing.xs }}
            >
              {PAYMENT_CATEGORIES.map((item) => {
                const selected = value === item.value;
                return (
                  <Pressable
                    key={item.value}
                    onPress={() => onChange(item.value)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected
                          ? theme.colors.primarySoft
                          : theme.colors.surface,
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
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        />
      </View>

      <View style={[styles.row, { gap: theme.spacing.sm }]}>
        <View style={[styles.field, styles.half]}>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Amount (INR)
          </Text>
          <Controller
            control={control}
            name="amountRupees"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={inputStyle}
                placeholder="1499.00"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="decimal-pad"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.amountRupees ? (
            <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
              {errors.amountRupees.message}
            </Text>
          ) : null}
        </View>

        <View style={[styles.field, styles.half]}>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Due Date * (YYYY-MM-DD)
          </Text>
          <Controller
            control={control}
            name="dueDate"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={inputStyle}
                placeholder="2027-01-10"
                placeholderTextColor={theme.colors.textMuted}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.dueDate ? (
            <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
              {errors.dueDate.message}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          Payee / Provider
        </Text>
        <Controller
          control={control}
          name="payee"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={inputStyle}
              placeholder="e.g. BESCOM, Airtel, HDFC"
              placeholderTextColor={theme.colors.textMuted}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value ?? ''}
            />
          )}
        />
      </View>

      <View style={styles.field}>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          Recurrence
        </Text>
        <Controller
          control={control}
          name="recurrence"
          render={({ field: { onChange, value } }) => (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: theme.spacing.xs }}
            >
              {RECURRENCE_OPTIONS.map((option) => {
                const selected = value === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => onChange(option.value)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected
                          ? theme.colors.primarySoft
                          : theme.colors.surface,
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
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        />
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
              placeholder="Optional notes"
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
          {isSubmitting ? 'Saving...' : submitLabel}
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
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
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
  submitButton: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 4,
  },
});
