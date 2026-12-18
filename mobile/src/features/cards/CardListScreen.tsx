import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';
import { CardSummary } from '../../domain/cards/CardModels';

interface CardListScreenProps {
  cards: CardSummary[];
  onSelectCard: (card: CardSummary) => void;
  onAddCard: () => void;
}

export function CardListScreen({ cards, onSelectCard, onAddCard }: CardListScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Cards</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add card"
          style={styles.addButton}
          onPress={onAddCard}
        >
          <Text style={styles.addButtonText}>Add card</Text>
        </Pressable>
      </View>

      {cards.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No cards saved yet</Text>
          <Text style={styles.emptySubtitle}>
            Store card references with masked numbers and expiry dates. Never store CVV or PINs.
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add your first card"
            style={styles.primaryButton}
            onPress={onAddCard}
          >
            <Text style={styles.primaryButtonText}>Add your first card</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={cards}
          keyExtractor={item => item.vaultItemId}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.nickname} ${item.maskedNumber}`}
              style={styles.cardTile}
              onPress={() => onSelectCard(item)}
            >
              <View style={styles.tileTop}>
                <Text style={styles.issuerLabel}>
                  {item.issuer} • {item.network} ({item.cardType})
                </Text>
                <Text style={styles.expiryText}>{item.expiryDisplay}</Text>
              </View>
              <Text style={styles.nicknameText}>{item.nickname}</Text>
              <Text style={styles.maskedText}>{item.maskedNumber}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: typography.scale.titleLarge,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  addButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    minHeight: 44,
    borderRadius: 8,
    justifyContent: 'center',
  },
  addButtonText: {
    color: colors.surface,
    fontWeight: '600',
    fontSize: typography.scale.caption,
  },
  listContent: {
    gap: 12,
  },
  cardTile: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 6,
  },
  tileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  issuerLabel: {
    fontSize: typography.scale.small,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  expiryText: {
    fontSize: typography.scale.small,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  nicknameText: {
    fontSize: typography.scale.body,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  maskedText: {
    fontSize: typography.scale.body,
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 12,
  },
  emptyTitle: {
    fontSize: typography.scale.title,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: typography.scale.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: colors.primary,
    minHeight: 48,
    paddingHorizontal: 24,
    borderRadius: 10,
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryButtonText: {
    color: colors.surface,
    fontWeight: '600',
    fontSize: typography.scale.body,
  },
});
