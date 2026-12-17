import { File } from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';
import {
  deleteRemindersForReference,
  reconcileNotifications,
  syncDefaultRemindersForReference,
} from '@/src/features/reminders/application/use-cases/reminderUseCases';
import {
  Card,
  EmptyState,
  LoadingState,
  ScreenContainer,
} from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import {
  deleteDocument,
  getDocumentById,
  getDocumentForPreview,
  PickedDocumentFile,
  updateDocument,
} from '../../application/use-cases/documentUseCases';
import {
  CreateDocumentInput,
  DocumentRecord,
} from '../../domain/entities/Document';
import {
  getDocumentCategoryLabel,
  getDocumentExpiryStatus,
} from '../../domain/rules/documentStatus';
import { DocumentForm } from '../forms/DocumentForm';

export function DocumentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const container = useAppContainer();
  const { documents: docRepo, fileStore } = container;
  const { theme } = useAppTheme();

  const [document, setDocument] = useState<DocumentRecord | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(id));
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [imagePreviewUri, setImagePreviewUri] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!id) {
      return;
    }

    getDocumentById(docRepo, id)
      .then((found) => {
        if (active) setDocument(found);
      })
      .catch(() => {
        logger.error('Documents', 'Failed to decrypt document detail');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [docRepo, id]);

  const handleUpdate = async (
    input: CreateDocumentInput,
    pickedFile: PickedDocumentFile | null
  ) => {
    if (!document) return;
    setIsSubmitting(true);
    try {
      const updated = await updateDocument(
        docRepo,
        fileStore,
        document.id,
        input,
        pickedFile
      );
      if (updated) {
        if (updated.expiryDate) {
          await syncDefaultRemindersForReference(
            container.reminders,
            'document',
            updated.id,
            [30, 7, 1]
          );
        } else {
          await deleteRemindersForReference(
            container.reminders,
            'document',
            updated.id
          );
        }
        await reconcileNotifications(container, container.notifications);
        setDocument(updated);
        setIsEditing(false);
      }
    } catch {
      logger.error('Documents', 'Failed to update encrypted document');
      Alert.alert('Update Failed', 'Unable to encrypt and update document.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePreview = async () => {
    if (!document?.encryptedFilePath) return;
    setIsPreviewing(true);
    let tempCleanup: (() => void) | null = null;

    try {
      const preview = await getDocumentForPreview(fileStore, document);
      if (!preview) {
        return;
      }

      if (preview.kind === 'image') {
        setImagePreviewUri(preview.dataUri);
        return;
      }

      tempCleanup = preview.handle.cleanup;
      const tempFile = new File(preview.handle.uri);

      if (
        Platform.OS !== 'web' &&
        (await File.canPreview(tempFile))
      ) {
        await File.preview(tempFile, {
          title: document.title,
          mimeType: document.mimeType ?? undefined,
        });
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(preview.handle.uri, {
          mimeType: document.mimeType ?? undefined,
          dialogTitle: document.title,
        });
      } else {
        Alert.alert(
          'Preview Unavailable',
          'No document viewer is available on this platform.'
        );
      }
    } catch {
      logger.error('Documents', 'Failed to decrypt document for preview');
      Alert.alert(
        'Preview Failed',
        'Unable to decrypt this document attachment.'
      );
    } finally {
      if (tempCleanup) {
        tempCleanup();
      }
      setIsPreviewing(false);
    }
  };

  const confirmDelete = () => {
    if (!document) return;
    Alert.alert(
      'Delete Document',
      'Delete this document record and its encrypted attachment? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteRemindersForReference(
                container.reminders,
                'document',
                document.id
              );
              await deleteDocument(docRepo, fileStore, document.id);
              await reconcileNotifications(container, container.notifications);
              router.back();
            } catch {
              logger.error('Documents', 'Failed to delete document');
              Alert.alert('Delete Failed', 'Unable to delete document.');
            }
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState message="Decrypting document..." />
      </ScreenContainer>
    );
  }

  if (!document) {
    return (
      <ScreenContainer>
        <EmptyState
          icon={{ ios: 'doc.text', android: 'description', web: 'description' }}
          title="Document not found"
          description="This document may have been deleted or could not be decrypted."
          actionLabel="Back to Vault"
          onActionPress={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  const expiryBadge = getDocumentExpiryStatus(document.expiryDate);

  return (
    <ScreenContainer>
      {isEditing ? (
        <View style={{ gap: theme.spacing.md }}>
          <DocumentForm
            initialDocument={document}
            submitLabel="Save Changes"
            isSubmitting={isSubmitting}
            onSubmit={handleUpdate}
          />
          <Pressable
            onPress={() => setIsEditing(false)}
            style={[
              styles.secondaryButton,
              {
                borderColor: theme.colors.border,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={[theme.typography.subheading, { color: theme.colors.textSecondary }]}>
              Cancel
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ gap: theme.spacing.md }}>
          <Card elevated>
            <Text style={[theme.typography.caption, { color: theme.colors.primary }]}>
              {getDocumentCategoryLabel(document.documentType).toUpperCase()} • {expiryBadge.label}
            </Text>
            <Text
              style={[
                theme.typography.title,
                { color: theme.colors.textPrimary, marginTop: 4 },
              ]}
            >
              {document.title}
            </Text>
            {document.maskedReference ? (
              <Text
                style={[
                  theme.typography.heading,
                  { color: theme.colors.textSecondary, marginTop: theme.spacing.sm },
                ]}
              >
                {document.maskedReference}
              </Text>
            ) : null}
          </Card>

          <Card>
            <View style={[styles.detailRow, { borderBottomColor: theme.colors.border }]}>
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
                Issuer
              </Text>
              <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
                {document.issuer ?? 'Not set'}
              </Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: theme.colors.border }]}>
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
                Issue Date
              </Text>
              <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
                {document.issueDate ?? 'Not set'}
              </Text>
            </View>
            <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
                Expiry Date
              </Text>
              <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
                {document.expiryDate ?? 'No expiry'}
              </Text>
            </View>
          </Card>

          {document.encryptedFilePath ? (
            <Pressable
              onPress={() => {
                void handlePreview();
              }}
              disabled={isPreviewing}
              style={[
                styles.primaryButton,
                {
                  backgroundColor: theme.colors.primarySoft,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={[theme.typography.subheading, { color: theme.colors.primary }]}>
                {isPreviewing
                  ? 'Decrypting Attachment...'
                  : 'Preview Encrypted Attachment'}
              </Text>
            </Pressable>
          ) : null}

          {document.notes ? (
            <Card>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                Notes
              </Text>
              <Text
                style={[
                  theme.typography.body,
                  { color: theme.colors.textPrimary, marginTop: 4 },
                ]}
              >
                {document.notes}
              </Text>
            </Card>
          ) : null}

          <View style={[styles.actionsRow, { gap: theme.spacing.sm }]}>
            <Pressable
              onPress={() => setIsEditing(true)}
              style={[
                styles.primaryButton,
                {
                  backgroundColor: theme.colors.primary,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.subheading,
                  { color: theme.colors.primaryForeground },
                ]}
              >
                Edit Document
              </Text>
            </Pressable>

            <Pressable
              onPress={confirmDelete}
              style={[
                styles.secondaryButton,
                {
                  borderColor: theme.colors.danger,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={[theme.typography.subheading, { color: theme.colors.danger }]}>
                Delete
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      <Modal
        visible={Boolean(imagePreviewUri)}
        transparent
        animationType="fade"
        onRequestClose={() => setImagePreviewUri(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            onPress={() => setImagePreviewUri(null)}
            style={styles.modalCloseButton}
          >
            <Text style={styles.modalCloseText}>Close Preview</Text>
          </Pressable>
          {imagePreviewUri ? (
            <Image
              source={{ uri: imagePreviewUri }}
              style={styles.previewImage}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  primaryButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  secondaryButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderWidth: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCloseButton: {
    position: 'absolute',
    top: 52,
    right: 20,
    zIndex: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 8,
  },
  modalCloseText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  previewImage: {
    width: '100%',
    height: '80%',
  },
});
