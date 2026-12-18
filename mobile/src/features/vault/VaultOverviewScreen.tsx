import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';
import { CardSummary } from '../../domain/cards/CardModels';
import { DocumentSummary } from '../../domain/documents/DocumentModels';
import { searchSafeVaultMetadata } from '../../domain/vault/VaultSearch';

interface VaultOverviewScreenProps {
  cards: CardSummary[];
  documents: DocumentSummary[];
  onOpenCards: () => void;
  onOpenDocuments: () => void;
}

export function VaultOverviewScreen({
  cards,
  documents,
  onOpenCards,
  onOpenDocuments,
}: VaultOverviewScreenProps) {
  const [query, setQuery] = useState('');
  const results = searchSafeVaultMetadata(query, cards, documents);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Vault</Text>

      <TextInput
        accessibilityLabel="Search vault metadata"
        placeholder="Search by nickname, issuer, or category"
        placeholderTextColor={colors.textSecondary}
        value={query}
        onChangeText={setQuery}
        style={styles.searchInput}
      />

      {query.trim().length > 0 ? (
        <View style={styles.resultsBox}>
          {results.length === 0 ? (
            <Text style={styles.emptyText}>No matching records.</Text>
          ) : (
            results.map(r => (
              <View key={r.id} style={styles.resultRow}>
                <Text style={styles.resultTitle}>{r.title}</Text>
                <Text style={styles.resultSub}>
                  {r.kind} • {r.subtitle} {r.maskedIdentifier ?? ''}
                </Text>
              </View>
            ))
          )}
        </View>
      ) : (
        <View style={styles.categories}>
          <Pressable accessibilityRole="button" style={styles.categoryTile} onPress={onOpenCards}>
            <Text style={styles.categoryTitle}>Cards</Text>
            <Text style={styles.categoryCount}>{cards.length} saved</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={styles.categoryTile} onPress={onOpenDocuments}>
            <Text style={styles.categoryTitle}>Documents</Text>
            <Text style={styles.categoryCount}>{documents.length} saved</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20, gap: 16 },
  title: { fontSize: typography.scale.titleLarge, fontWeight: '700', color: colors.textPrimary },
  searchInput: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 48,
    fontSize: typography.scale.body,
    color: colors.textPrimary,
  },
  categories: { gap: 12 },
  categoryTile: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryTitle: { fontSize: typography.scale.body, fontWeight: '700', color: colors.textPrimary },
  categoryCount: { fontSize: typography.scale.caption, color: colors.textSecondary },
  resultsBox: { gap: 10 },
  resultRow: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    gap: 4,
  },
  resultTitle: { fontSize: typography.scale.body, fontWeight: '600', color: colors.textPrimary },
  resultSub: { fontSize: typography.scale.small, color: colors.textSecondary },
  emptyText: { color: colors.textSecondary, textAlign: 'center', marginTop: 12 },
});
