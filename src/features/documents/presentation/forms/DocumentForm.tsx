import { zodResolver } from '@hookform/resolvers/zod';
import * as DocumentPicker from 'expo-document-picker';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAppTheme } from '@/src/shared/theme';

import { PickedDocumentFile } from '../../application/use-cases/documentUseCases';
import {
  documentFormSchema,
  DocumentFormValues,
} from '../../application/validation/documentSchema';
import {
  CreateDocumentInput,
  DocumentRecord,
} from '../../domain/entities/Document';
import { DOCUMENT_CATEGORIES } from '../../domain/rules/documentStatus';

interface DocumentFormProps {
  initialDocument?: DocumentRecord;
  submitLabel: string;
  isSubmitting?: boolean;
  onSubmit: (
    input: CreateDocumentInput,
    pickedFile: PickedDocumentFile | null
  ) => Promise<void>;
}

function toOptionalText(value?: string): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

export function DocumentForm({
  initialDocument,
  submitLabel,
  isSubmitting = false,
  onSubmit,
}: DocumentFormProps) {
  const { theme } = useAppTheme();
  const [pickedFile, setPickedFile] = useState<PickedDocumentFile | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<DocumentFormValues>({
    resolver: zodResolver(documentFormSchema),
    defaultValues: {
      documentType: initialDocument?.documentType ?? 'aadhaar',
      title: initialDocument?.title ?? '',
      issuer: initialDocument?.issuer ?? '',
      maskedReference: initialDocument?.maskedReference ?? '',
      issueDate: initialDocument?.issueDate ?? '',
      expiryDate: initialDocument?.expiryDate ?? '',
      notes: initialDocument?.notes ?? '',
    },
  });

  const handlePickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      setPickedFile({
        uri: asset.uri,
        mimeType: asset.mimeType ?? 'application/octet-stream',
        fileName: asset.name,
      });
    } catch {
      Alert.alert(
        'Import Failed',
        'Unable to open the document picker on this device.'
      );
    }
  };

  const handleValidSubmit = async (values: DocumentFormValues) => {
    await onSubmit(
      {
        documentType: values.documentType,
        title: values.title.trim(),
        issuer: toOptionalText(values.issuer),
        maskedReference: toOptionalText(values.maskedReference),
        issueDate: toOptionalText(values.issueDate),
        expiryDate: toOptionalText(values.expiryDate),
        notes: toOptionalText(values.notes),
      },
      pickedFile
    );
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
          Category *
        </Text>
        <Controller
          control={control}
          name="documentType"
          render={({ field: { onChange, value } }) => (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: theme.spacing.xs }}
            >
              {DOCUMENT_CATEGORIES.map((category) => {
                const selected = value === category.value;
                return (
                  <Pressable
                    key={category.value}
                    onPress={() => onChange(category.value)}
                    accessibilityRole="button"
                    style={[
                      styles.categoryChip,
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
                      {category.label}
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
          Document Title *
        </Text>
        <Controller
          control={control}
          name="title"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={inputStyle}
              placeholder="e.g. Personal Passport"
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
          Issuer
        </Text>
        <Controller
          control={control}
          name="issuer"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={inputStyle}
              placeholder="e.g. UIDAI, Income Tax Dept, RTO"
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
          Masked Reference (Recommended: e.g. XXXX-1234)
        </Text>
        <Controller
          control={control}
          name="maskedReference"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={inputStyle}
              placeholder="XXXX-1234"
              placeholderTextColor={theme.colors.textMuted}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value ?? ''}
            />
          )}
        />
      </View>

      <View style={[styles.row, { gap: theme.spacing.sm }]}>
        <View style={[styles.field, styles.half]}>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Issue Date (YYYY-MM-DD)
          </Text>
          <Controller
            control={control}
            name="issueDate"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={inputStyle}
                placeholder="2024-01-15"
                placeholderTextColor={theme.colors.textMuted}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.issueDate ? (
            <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
              {errors.issueDate.message}
            </Text>
          ) : null}
        </View>

        <View style={[styles.field, styles.half]}>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Expiry Date (YYYY-MM-DD)
          </Text>
          <Controller
            control={control}
            name="expiryDate"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={inputStyle}
                placeholder="2034-01-14"
                placeholderTextColor={theme.colors.textMuted}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.expiryDate ? (
            <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
              {errors.expiryDate.message}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          Attachment (PDF or Image — Encrypted at Rest)
        </Text>
        <Pressable
          onPress={() => {
            void handlePickFile();
          }}
          accessibilityRole="button"
          style={[
            styles.pickerButton,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Text style={[theme.typography.body, { color: theme.colors.primary }]}>
            {pickedFile
              ? `Selected: ${pickedFile.fileName}`
              : initialDocument?.encryptedFilePath
                ? 'Replace Encrypted Attachment'
                : 'Choose PDF or Image'}
          </Text>
        </Pressable>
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
  categoryChip: {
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
  pickerButton: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    alignItems: 'center',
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
