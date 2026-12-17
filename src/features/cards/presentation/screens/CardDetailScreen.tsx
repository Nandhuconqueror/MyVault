import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';
import {
  Card as SurfaceCard,
  EmptyState,
  LoadingState,
  ScreenContainer,
} from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import {
  deleteCard,
  getCardById,
  updateCard,
} from '../../application/use-cases/cardUseCases';
import { Card, CreateCardInput } from '../../domain/entities/Card';
import {
  formatCardExpiry,
  formatMaskedCardNumber,
} from '../../domain/rules/cardFormatting';
import { CardForm } from '../forms/CardForm';

export function CardDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { cards: cardRepo } = useAppContainer();
  const { theme } = useAppTheme();

  const [card, setCard] = useState<Card | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(id));
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    if (!id) {
      return;
    }

    getCardById(cardRepo, id)
      .then((found) => {
        if (active) setCard(found);
      })
      .catch(() => {
        logger.error('Wallet', 'Failed to decrypt card detail');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [cardRepo, id]);

  const handleUpdate = async (input: CreateCardInput) => {
    if (!card) return;
    setIsSubmitting(true);
    try {
      const updated = await updateCard(cardRepo, card.id, input);
      if (updated) {
        setCard(updated);
        setIsEditing(false);
      }
    } catch {
      logger.error('Wallet', 'Failed to update encrypted card');
      Alert.alert('Update Failed', 'Unable to encrypt and update card.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = () => {
    if (!card) return;
    Alert.alert(
      'Delete Card',
      'Remove this card reference from MyVault? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCard(cardRepo, card.id);
              router.back();
            } catch {
              logger.error('Wallet', 'Failed to delete card');
              Alert.alert('Delete Failed', 'Unable to remove card.');
            }
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState message="Decrypting card..." />
      </ScreenContainer>
    );
  }

  if (!card) {
    return (
      <ScreenContainer>
        <EmptyState
          icon={{ ios: 'creditcard', android: 'credit_card', web: 'credit_card' }}
          title="Card not found"
          description="This card may have been deleted or could not be decrypted."
          actionLabel="Back to Wallet"
          onActionPress={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  const expiry = formatCardExpiry(card.expiryMonth, card.expiryYear);

  return (
    <ScreenContainer>
      {isEditing ? (
        <View style={{ gap: theme.spacing.md }}>
          <CardForm
            initialCard={card}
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
          <SurfaceCard elevated>
            <Text style={[theme.typography.caption, { color: theme.colors.primary }]}>
              {card.cardType.toUpperCase()} {card.network ? `• ${card.network}` : ''}
            </Text>
            <Text
              style={[
                theme.typography.title,
                { color: theme.colors.textPrimary, marginTop: 4 },
              ]}
            >
              {card.cardName}
            </Text>
            <Text
              style={[
                theme.typography.heading,
                { color: theme.colors.textSecondary, marginTop: theme.spacing.sm },
              ]}
            >
              {formatMaskedCardNumber(card.lastFourDigits)}
            </Text>
            {card.bankName ? (
              <Text
                style={[
                  theme.typography.body,
                  { color: theme.colors.textSecondary, marginTop: 4 },
                ]}
              >
                {card.bankName}
              </Text>
            ) : null}
          </SurfaceCard>

          <SurfaceCard>
            <View style={[styles.detailRow, { borderBottomColor: theme.colors.border }]}>
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
                Expiry
              </Text>
              <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
                {expiry ?? 'Not set'}
              </Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: theme.colors.border }]}>
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
                Billing Day
              </Text>
              <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
                {card.billingDay ? `Day ${card.billingDay}` : 'Not set'}
              </Text>
            </View>
            <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
                Payment Due Day
              </Text>
              <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
                {card.dueDay ? `Day ${card.dueDay}` : 'Not set'}
              </Text>
            </View>
          </SurfaceCard>

          {card.notes ? (
            <SurfaceCard>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                Notes
              </Text>
              <Text
                style={[
                  theme.typography.body,
                  { color: theme.colors.textPrimary, marginTop: 4 },
                ]}
              >
                {card.notes}
              </Text>
            </SurfaceCard>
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
                Edit Card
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
});
