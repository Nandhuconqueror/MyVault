import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';
import { DocumentSummary } from '../../domain/documents/DocumentModels';

interface DocumentListScreenProps {
  documents: DocumentSummary[];
  onSelectDocument: (doc: DocumentSummary) => void;
  onAddDocument: () => void;
}

export function DocumentListScreen({
  documents,
  onSelectDocument,
  onAddDocument,
}: DocumentListScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Documents</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add document"
          style={styles.addButton}
          onPress={onAddDocument}
        >
          <Text style={styles.addButtonText}>Add document</Text>
        </Pressable>
      </View>

      {documents.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No documents saved yet</Text>
          <Text style={styles.emptySubtitle}>
            Keep encrypted copies of your PAN, Driving Licence, Passport, or other personal records.
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add your first document"
            style={styles.primaryButton}
            onPress={onAddDocument}
          >
            <Text style={styles.primaryButtonText}>Add your first document</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={documents}
          keyExtractor={item => item.vaultItemId}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.displayName} ${item.category}`}
              style={styles.docTile}
              onPress={() => onSelectDocument(item)}
            >
              <View style={styles.tileTop}>
                <Text style={styles.categoryLabel}>{item.category}</Text>
                {item.attachmentCount > 0 ? (
                  <Text style={styles.attachmentBadge}>
                    {`${item.attachmentCount} encrypted file${item.attachmentCount > 1 ? 's' : ''}`}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.docName}>{item.displayName}</Text>
              {item.maskedNumber ? (
                <Text style={styles.maskedText}>{item.maskedNumber}</Text>
              ) : null}
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: { fontSize: typography.scale.titleLarge, fontWeight: '700', color: colors.textPrimary },
  addButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    minHeight: 44,
    borderRadius: 8,
    justifyContent: 'center',
  },
  addButtonText: { color: colors.surface, fontWeight: '600', fontSize: typography.scale.caption },
  listContent: { gap: 12 },
  docTile: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 6,
  },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  categoryLabel: { fontSize: typography.scale.small, color: colors.textSecondary, fontWeight: '600' },
  attachmentBadge: {
    fontSize: typography.scale.small,
    color: colors.success,
    fontWeight: '600',
  },
  docName: { fontSize: typography.scale.body, fontWeight: '700', color: colors.textPrimary },
  maskedText: { fontSize: typography.scale.caption, color: colors.primary, fontVariant: ['tabular-nums'] },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  emptyTitle: { fontSize: typography.scale.title, fontWeight: '700', color: colors.textPrimary },
  emptySubtitle: { fontSize: typography.scale.caption, color: colors.textSecondary, textAlign: 'center' },
  primaryButton: {
    backgroundColor: colors.primary,
    minHeight: 48,
    paddingHorizontal: 24,
    borderRadius: 10,
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryButtonText: { color: colors.surface, fontWeight: '600', fontSize: typography.scale.body },
});
