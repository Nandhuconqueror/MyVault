import React, { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';
import {
  AttachmentMetadata,
  DocumentSecretPayload,
  DocumentSummary,
} from '../../domain/documents/DocumentModels';

interface DocumentDetailScreenProps {
  document: DocumentSummary;
  attachments: AttachmentMetadata[];
  onReauthenticateAndReveal: () => Promise<DocumentSecretPayload>;
  onOpenAttachmentPreview: (
    attachment: AttachmentMetadata,
  ) => Promise<{ tempPreviewPath: string; cleanup: () => Promise<void> }>;
  onDelete: () => Promise<void>;
}

export function DocumentDetailScreen({
  document,
  attachments,
  onReauthenticateAndReveal,
  onOpenAttachmentPreview,
  onDelete,
}: DocumentDetailScreenProps) {
  const [revealed, setRevealed] = useState<DocumentSecretPayload | null>(null);
  const [previewPath, setPreviewPath] = useState<string | null>(null);
  const cleanupRef = useRef<(() => Promise<void>) | null>(null);
  const [error, setError] = useState<string | null>(null);

  const closePreview = async () => {
    if (cleanupRef.current) {
      await cleanupRef.current().catch(() => {});
      cleanupRef.current = null;
    }
    setPreviewPath(null);
  };

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        setRevealed(null);
        closePreview();
      }
    });
    return () => {
      sub.remove();
      closePreview();
    };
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

  const handlePreview = async (att: AttachmentMetadata) => {
    setError(null);
    try {
      await closePreview();
      const res = await onOpenAttachmentPreview(att);
      cleanupRef.current = res.cleanup;
      setPreviewPath(res.tempPreviewPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not decrypt attachment.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.category}>{document.category}</Text>
        <Text style={styles.name}>{document.displayName}</Text>
        <Text style={styles.number}>
          {revealed?.documentNumber
            ? revealed.documentNumber
            : document.maskedNumber ?? 'No number saved'}
        </Text>
        {revealed?.issuingAuthority ? (
          <Text style={styles.meta}>Issuer: {revealed.issuingAuthority}</Text>
        ) : null}
        {revealed?.expiryDate ? (
          <Text style={styles.meta}>Expiry: {revealed.expiryDate}</Text>
        ) : null}
      </View>

      <Text style={styles.disclaimer}>
        Stored as a personal encrypted reference. MyVault does not verify official document validity.
      </Text>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={revealed ? 'Hide details' : 'View securely'}
        style={styles.primaryButton}
        onPress={revealed ? () => setRevealed(null) : handleReveal}
      >
        <Text style={styles.primaryButtonText}>
          {revealed ? 'Hide details' : 'View securely'}
        </Text>
      </Pressable>

      {attachments.map(att => (
        <Pressable
          key={att.attachmentId}
          accessibilityRole="button"
          accessibilityLabel={`Preview encrypted attachment ${att.contentType}`}
          style={styles.secondaryButton}
          onPress={() => handlePreview(att)}
        >
          <Text style={styles.secondaryButtonText}>
            Decrypt & Preview ({att.contentType})
          </Text>
        </Pressable>
      ))}

      {previewPath ? (
        <View style={styles.previewBanner}>
          <Text style={styles.previewText}>Preview active in protected temp storage</Text>
          <Pressable accessibilityRole="button" onPress={closePreview}>
            <Text style={styles.closePreviewText}>Close preview & wipe temp file</Text>
          </Pressable>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete document"
        style={styles.dangerOutlineButton}
        onPress={onDelete}
      >
        <Text style={styles.dangerText}>Delete document</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20, gap: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 8,
  },
  category: { fontSize: typography.scale.small, color: colors.textSecondary, fontWeight: '600' },
  name: { fontSize: typography.scale.title, fontWeight: '700', color: colors.textPrimary },
  number: { fontSize: typography.scale.titleLarge, color: colors.primary, fontVariant: ['tabular-nums'] },
  meta: { fontSize: typography.scale.caption, color: colors.textPrimary },
  disclaimer: { fontSize: typography.scale.small, color: colors.textSecondary },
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
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
    borderWidth: 1,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: { color: colors.primary, fontWeight: '600', fontSize: typography.scale.caption },
  previewBanner: {
    backgroundColor: colors.surface,
    borderColor: colors.success,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    gap: 6,
  },
  previewText: { color: colors.success, fontSize: typography.scale.small, fontWeight: '600' },
  closePreviewText: { color: colors.primary, fontSize: typography.scale.caption, fontWeight: '600' },
  dangerOutlineButton: {
    borderColor: colors.danger,
    borderWidth: 1,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  dangerText: { color: colors.danger, fontSize: typography.scale.body, fontWeight: '600' },
});
