import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  Card,
  EmptyState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
} from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import { DocumentType } from '../../domain/entities/Document';
import {
  DOCUMENT_CATEGORIES,
  getDocumentCategoryLabel,
  getDocumentExpiryStatus,
} from '../../domain/rules/documentStatus';
import { useDocuments } from '../hooks/useDocuments';

export function DocumentsListScreen() {
  const { theme } = useAppTheme();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<DocumentType | 'all'>('all');
  const { documents, isLoading, error } = useDocuments(query, category);

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={[theme.typography.title, { color: theme.colors.textPrimary }]}>
            Document Vault
          </Text>
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.textSecondary, marginTop: 2 },
            ]}
          >
            Encrypted identity records and attachments
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/documents/add')}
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
            + Add Doc
          </Text>
        </Pressable>
      </View>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search title, issuer, or reference..."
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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: theme.spacing.xs }}
      >
        <Pressable
          onPress={() => setCategory('all')}
          style={[
            styles.filterChip,
            {
              backgroundColor:
                category === 'all'
                  ? theme.colors.primarySoft
                  : theme.colors.surface,
              borderColor:
                category === 'all' ? theme.colors.primary : theme.colors.border,
              borderRadius: theme.radius.pill,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.caption,
              {
                color:
                  category === 'all'
                    ? theme.colors.primary
                    : theme.colors.textSecondary,
              },
            ]}
          >
            All
          </Text>
        </Pressable>
        {DOCUMENT_CATEGORIES.map((item) => {
          const selected = category === item.value;
          return (
            <Pressable
              key={item.value}
              onPress={() => setCategory(item.value)}
              style={[
                styles.filterChip,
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
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionHeader title={`Documents (${documents.length})`} />

      {isLoading ? (
        <LoadingState message="Decrypting documents..." />
      ) : error ? (
        <Card>
          <Text style={[theme.typography.body, { color: theme.colors.danger }]}>
            {error}
          </Text>
        </Card>
      ) : documents.length === 0 ? (
        <EmptyState
          icon={{ ios: 'doc.text', android: 'description', web: 'description' }}
          title={query || category !== 'all' ? 'No matching documents' : 'No documents stored'}
          description="Import Aadhaar, PAN, Passport, RC, Insurance, or custom PDFs/images. All metadata and files are encrypted at rest."
          actionLabel={
            query || category !== 'all' ? undefined : 'Add First Document'
          }
          onActionPress={
            query || category !== 'all'
              ? undefined
              : () => router.push('/documents/add')
          }
        />
      ) : (
        <View style={{ gap: theme.spacing.sm }}>
          {documents.map((doc) => {
            const expiryBadge = getDocumentExpiryStatus(doc.expiryDate);
            const badgeColor =
              expiryBadge.status === 'expired'
                ? theme.colors.danger
                : expiryBadge.status === 'expiring_soon'
                  ? theme.colors.warning
                  : expiryBadge.status === 'valid'
                    ? theme.colors.success
                    : theme.colors.textMuted;

            return (
              <Pressable
                key={doc.id}
                onPress={() =>
                  router.push({
                    pathname: '/documents/[id]',
                    params: { id: doc.id },
                  })
                }
                accessibilityRole="button"
              >
                <Card>
                  <View style={styles.docTopRow}>
                    <Text
                      style={[
                        theme.typography.subheading,
                        { color: theme.colors.textPrimary, flex: 1 },
                      ]}
                    >
                      {doc.title}
                    </Text>
                    <Text style={[theme.typography.caption, { color: badgeColor }]}>
                      {expiryBadge.label}
                    </Text>
                  </View>

                  <Text
                    style={[
                      theme.typography.body,
                      { color: theme.colors.textSecondary, marginTop: 4 },
                    ]}
                  >
                    {getDocumentCategoryLabel(doc.documentType)}
                    {doc.maskedReference ? `  •  ${doc.maskedReference}` : ''}
                  </Text>

                  <View style={styles.docMetaRow}>
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textMuted },
                      ]}
                    >
                      {doc.expiryDate ? `Exp ${doc.expiryDate}` : 'No expiry'}
                    </Text>
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textMuted },
                      ]}
                    >
                      {doc.encryptedFilePath ? 'Encrypted File Attached' : 'Metadata Only'}
                    </Text>
                  </View>
                </Card>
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
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
  },
  docTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  docMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
});
