import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';
import {
  DocumentCategory,
  DocumentInput,
  validateDocumentInput,
} from '../../domain/documents/DocumentModels';

interface DocumentFormScreenProps {
  initial?: Partial<DocumentInput>;
  onPickAttachment?: () => Promise<string | null>;
  onSave: (input: DocumentInput) => Promise<void>;
  onCancel: () => void;
}

const CATEGORIES: DocumentCategory[] = [
  'DrivingLicence',
  'PAN',
  'Aadhaar',
  'Passport',
  'VoterID',
  'Other',
];

export function DocumentFormScreen({
  initial,
  onPickAttachment,
  onSave,
  onCancel,
}: DocumentFormScreenProps) {
  const [category, setCategory] = useState<DocumentCategory>(initial?.category ?? 'PAN');
  const [displayName, setDisplayName] = useState(initial?.displayName ?? '');
  const [issuingAuthority, setIssuingAuthority] = useState(initial?.issuingAuthority ?? '');
  const [documentNumber, setDocumentNumber] = useState(initial?.documentNumber ?? '');
  const [issueDate, setIssueDate] = useState(initial?.issueDate ?? '');
  const [expiryDate, setExpiryDate] = useState(initial?.expiryDate ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [attachedLabel, setAttachedLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleAttach = async () => {
    if (!onPickAttachment) {
      return;
    }
    const label = await onPickAttachment();
    if (label) {
      setAttachedLabel(label);
    }
  };

  const handleSave = async () => {
    setError(null);
    const input: DocumentInput = {
      category,
      displayName,
      issuingAuthority: issuingAuthority || undefined,
      documentNumber: documentNumber || undefined,
      issueDate: issueDate || undefined,
      expiryDate: expiryDate || undefined,
      notes: notes || undefined,
    };

    try {
      validateDocumentInput(input);
      setSaving(true);
      await onSave(input);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save document.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{initial ? 'Edit Document' : 'Add Document'}</Text>

      <View style={styles.infoBanner}>
        <Text style={styles.infoText}>
          Files and document numbers are encrypted on-device into a .mvault container before upload.
        </Text>
      </View>

      <View style={styles.row}>
        {CATEGORIES.map(c => (
          <Pressable
            key={c}
            accessibilityRole="button"
            style={[styles.chip, category === c && styles.chipActive]}
            onPress={() => setCategory(c)}
          >
            <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
          </Pressable>
        ))}
      </View>

      <TextInput
        accessibilityLabel="Document display name"
        placeholder="Display name (e.g. Personal PAN)"
        placeholderTextColor={colors.textSecondary}
        value={displayName}
        onChangeText={setDisplayName}
        style={styles.input}
      />

      <TextInput
        accessibilityLabel="Issuing authority"
        placeholder="Issuing authority (optional)"
        placeholderTextColor={colors.textSecondary}
        value={issuingAuthority}
        onChangeText={setIssuingAuthority}
        style={styles.input}
      />

      <TextInput
        accessibilityLabel="Document number (encrypted)"
        placeholder="Document number (encrypted, masked in lists)"
        placeholderTextColor={colors.textSecondary}
        value={documentNumber}
        onChangeText={setDocumentNumber}
        style={styles.input}
      />

      <View style={styles.row}>
        <TextInput
          accessibilityLabel="Issue date"
          placeholder="Issue YYYY-MM-DD"
          placeholderTextColor={colors.textSecondary}
          value={issueDate}
          onChangeText={setIssueDate}
          style={[styles.input, styles.halfInput]}
        />
        <TextInput
          accessibilityLabel="Expiry date"
          placeholder="Expiry YYYY-MM-DD"
          placeholderTextColor={colors.textSecondary}
          value={expiryDate}
          onChangeText={setExpiryDate}
          style={[styles.input, styles.halfInput]}
        />
      </View>

      {onPickAttachment ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Attach photo or PDF"
          style={styles.attachButton}
          onPress={handleAttach}
        >
          <Text style={styles.attachButtonText}>
            {attachedLabel ? `Attached: ${attachedLabel}` : 'Attach photo or PDF'}
          </Text>
        </Pressable>
      ) : null}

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
  infoBanner: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  infoText: { color: colors.primary, fontSize: typography.scale.small, fontWeight: '600' },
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
  attachButton: {
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachButtonText: { color: colors.primary, fontWeight: '600', fontSize: typography.scale.caption },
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
