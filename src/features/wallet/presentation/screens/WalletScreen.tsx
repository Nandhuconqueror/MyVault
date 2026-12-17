import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  CardSortOption,
} from '@/src/features/cards/application/use-cases/cardUseCases';
import {
  formatCardExpiry,
  formatMaskedCardNumber,
} from '@/src/features/cards/domain/rules/cardFormatting';
import { useCards } from '@/src/features/cards/presentation/hooks/useCards';
import {
  Card as SurfaceCard,
  EmptyState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
} from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

const SORT_OPTIONS: { label: string; value: CardSortOption }[] = [
  { label: 'Recent', value: 'recent' },
  { label: 'Name', value: 'name' },
  { label: 'Due Day', value: 'dueDay' },
];

export function WalletScreen() {
  const { theme } = useAppTheme();
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<CardSortOption>('recent');
  const { cards, isLoading, error } = useCards(query, sortBy);

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={[theme.typography.title, { color: theme.colors.textPrimary }]}>
            Wallet
          </Text>
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.textSecondary, marginTop: 2 },
            ]}
          >
            Encrypted masked card references
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/cards/add')}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.addButton,
            {
              backgroundColor: theme.colors.primary,
              borderRadius: theme.radius.md,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.primaryForeground },
            ]}
          >
            + Add Card
          </Text>
        </Pressable>
      </View>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search by nickname, bank, network, or last 4..."
        placeholderTextColor={theme.colors.textMuted}
        style={[
          styles.searchInput,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            color: theme.colors.textPrimary,
            borderRadius: theme.radius.md,
          },
        ]}
      />

      <View style={[styles.sortRow, { gap: theme.spacing.sm }]}>
        {SORT_OPTIONS.map((option) => {
          const selected = sortBy === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => setSortBy(option.value)}
              accessibilityRole="button"
              style={[
                styles.sortChip,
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
      </View>

      <SectionHeader
        title="Document Vault"
        actionLabel="Open Vault"
        onActionPress={() => router.push('/documents')}
      />
      <Pressable
        onPress={() => router.push('/documents')}
        accessibilityRole="button"
      >
        <SurfaceCard elevated>
          <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
            Encrypted Identity & Vehicle Documents
          </Text>
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.textSecondary, marginTop: 4 },
            ]}
          >
            Manage Aadhaar, PAN, Driving Licence, Passport, RC, Insurance, and encrypted PDF/image attachments.
          </Text>
        </SurfaceCard>
      </Pressable>

      <SectionHeader title={`Payment Cards (${cards.length})`} />

      {isLoading ? (
        <LoadingState message="Decrypting cards..." />
      ) : error ? (
        <SurfaceCard>
          <Text style={[theme.typography.body, { color: theme.colors.danger }]}>
            {error}
          </Text>
        </SurfaceCard>
      ) : cards.length === 0 ? (
        <EmptyState
          icon={{ ios: 'creditcard', android: 'credit_card', web: 'credit_card' }}
          title={query ? 'No matching cards' : 'No cards added yet'}
          description={
            query
              ? 'Try clearing your search filter.'
              : 'Add a credit or debit card reference. CVV, PIN, and OTPs are never collected.'
          }
          actionLabel={query ? undefined : 'Add First Card'}
          onActionPress={query ? undefined : () => router.push('/cards/add')}
        />
      ) : (
        <View style={{ gap: theme.spacing.sm }}>
          {cards.map((card) => {
            const expiry = formatCardExpiry(card.expiryMonth, card.expiryYear);
            return (
              <Pressable
                key={card.id}
                onPress={() =>
                  router.push({
                    pathname: '/cards/[id]',
                    params: { id: card.id },
                  })
                }
                accessibilityRole="button"
              >
                <SurfaceCard>
                  <View style={styles.cardTopRow}>
                    <Text
                      style={[
                        theme.typography.subheading,
                        { color: theme.colors.textPrimary, flex: 1 },
                      ]}
                    >
                      {card.cardName}
                    </Text>
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.primary },
                      ]}
                    >
                      {card.cardType.toUpperCase()}
                    </Text>
                  </View>

                  <Text
                    style={[
                      theme.typography.body,
                      {
                        color: theme.colors.textSecondary,
                        marginTop: 4,
                      },
                    ]}
                  >
                    {formatMaskedCardNumber(card.lastFourDigits)}
                    {card.bankName ? `  •  ${card.bankName}` : ''}
                    {card.network ? `  •  ${card.network}` : ''}
                  </Text>

                  <View style={styles.cardMetaRow}>
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textMuted },
                      ]}
                    >
                      {expiry ? `Exp ${expiry}` : 'No expiry'}
                    </Text>
                    {card.dueDay ? (
                      <Text
                        style={[
                          theme.typography.caption,
                          { color: theme.colors.textMuted },
                        ]}
                      >
                        Due Day {card.dueDay}
                      </Text>
                    ) : null}
                  </View>
                </SurfaceCard>
              </Pressable>
            );
          })}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  addButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  searchInput: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  sortRow: {
    flexDirection: 'row',
  },
  sortChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
});
