import { zodResolver } from '@hookform/resolvers/zod';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAppTheme } from '@/src/shared/theme';

import {
  eventFormSchema,
  EventFormValues,
} from '../../application/validation/eventSchema';
import {
  CalendarEvent,
  CreateEventInput,
} from '../../domain/entities/CalendarEvent';
import { EVENT_TYPES } from '../../domain/rules/eventRecurrence';

interface EventFormProps {
  initialEvent?: CalendarEvent;
  submitLabel: string;
  isSubmitting?: boolean;
  onSubmit: (input: CreateEventInput) => Promise<void>;
}

function toOptionalText(value?: string): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

export function EventForm({
  initialEvent,
  submitLabel,
  isSubmitting = false,
  onSubmit,
}: EventFormProps) {
  const { theme } = useAppTheme();

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: initialEvent?.title ?? '',
      eventType: initialEvent?.eventType ?? 'birthday',
      eventDate: initialEvent?.eventDate ?? '',
      repeatsYearly: initialEvent?.repeatsYearly ?? true,
      notes: initialEvent?.notes ?? '',
    },
  });

  const handleValidSubmit = async (values: EventFormValues) => {
    await onSubmit({
      title: values.title.trim(),
      eventType: values.eventType,
      eventDate: values.eventDate.trim(),
      repeatsYearly: values.repeatsYearly,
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
          Event Type *
        </Text>
        <Controller
          control={control}
          name="eventType"
          render={({ field: { onChange, value } }) => (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: theme.spacing.xs }}
            >
              {EVENT_TYPES.map((item) => {
                const selected = value === item.value;
                return (
                  <Pressable
                    key={item.value}
                    onPress={() => {
                      onChange(item.value);
                      if (
                        item.value === 'birthday' ||
                        item.value === 'anniversary'
                      ) {
                        setValue('repeatsYearly', true);
                      }
                    }}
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

      <View style={styles.field}>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          Title / Person Name *
        </Text>
        <Controller
          control={control}
          name="title"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={inputStyle}
              placeholder="e.g. Mom Birthday, Vehicle Insurance Renewal"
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
          Date * (YYYY-MM-DD)
        </Text>
        <Controller
          control={control}
          name="eventDate"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={inputStyle}
              placeholder="1995-08-14"
              placeholderTextColor={theme.colors.textMuted}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.eventDate ? (
          <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
            {errors.eventDate.message}
          </Text>
        ) : null}
      </View>

      <View
        style={[
          styles.switchRow,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderRadius: theme.radius.md,
          },
        ]}
      >
        <View style={styles.switchLabel}>
          <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
            Repeat Annually
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Feb 29 events appear on Feb 28 in non-leap years
          </Text>
        </View>
        <Controller
          control={control}
          name="repeatsYearly"
          render={({ field: { onChange, value } }) => (
            <Switch value={value} onValueChange={onChange} />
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderWidth: 1,
    gap: 12,
  },
  switchLabel: {
    flex: 1,
    gap: 2,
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
