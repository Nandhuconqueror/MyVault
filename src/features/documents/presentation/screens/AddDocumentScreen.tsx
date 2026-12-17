import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text } from 'react-native';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';
import {
  reconcileNotifications,
  syncDefaultRemindersForReference,
} from '@/src/features/reminders/application/use-cases/reminderUseCases';
import { ScreenContainer } from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import {
  importDocument,
  PickedDocumentFile,
} from '../../application/use-cases/documentUseCases';
import { CreateDocumentInput } from '../../domain/entities/Document';
import { DocumentForm } from '../forms/DocumentForm';

export function AddDocumentScreen() {
  const container = useAppContainer();
  const { documents: docRepo, fileStore } = container;
  const { theme } = useAppTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async (
    input: CreateDocumentInput,
    pickedFile: PickedDocumentFile | null
  ) => {
    setIsSubmitting(true);
    try {
      const created = await importDocument(docRepo, fileStore, input, pickedFile);
      if (created.expiryDate) {
        await syncDefaultRemindersForReference(
          container.reminders,
          'document',
          created.id,
          [30, 7, 1]
        );
        await reconcileNotifications(container, container.notifications);
      }
      router.back();
    } catch {
      logger.error('Documents', 'Failed to encrypt and import document');
      Alert.alert(
        'Import Failed',
        'Unable to encrypt and save this document securely. No plaintext was stored.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
        Document metadata and attached files are encrypted with AES-256-GCM before saving to device storage.
      </Text>
      <DocumentForm
        submitLabel="Encrypt & Save Document"
        isSubmitting={isSubmitting}
        onSubmit={handleCreate}
      />
    </ScreenContainer>
  );
}
