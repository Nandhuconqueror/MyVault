import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text } from 'react-native';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';
import { ScreenContainer } from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import { createCard } from '../../application/use-cases/cardUseCases';
import { CreateCardInput } from '../../domain/entities/Card';
import { CardForm } from '../forms/CardForm';

export function AddCardScreen() {
  const { cards: cardRepo } = useAppContainer();
  const { theme } = useAppTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async (input: CreateCardInput) => {
    setIsSubmitting(true);
    try {
      await createCard(cardRepo, input);
      router.back();
    } catch {
      logger.error('Wallet', 'Failed to encrypt and save card');
      Alert.alert(
        'Save Failed',
        'Unable to encrypt and store card securely. No data was saved.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
        All card details are encrypted at rest before saving. Never enter CVV, PIN, or OTPs.
      </Text>
      <CardForm
        submitLabel="Save Encrypted Card"
        isSubmitting={isSubmitting}
        onSubmit={handleCreate}
      />
    </ScreenContainer>
  );
}
