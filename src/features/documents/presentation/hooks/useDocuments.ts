import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';

import { getDocuments } from '../../application/use-cases/documentUseCases';
import { DocumentRecord, DocumentType } from '../../domain/entities/Document';

export function useDocuments(
  query: string,
  category: DocumentType | 'all'
) {
  const { documents: docRepo } = useAppContainer();
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await getDocuments(docRepo, { query, category });
      setDocuments(result);
    } catch {
      logger.error('Documents', 'Failed to decrypt or load documents');
      setError('Unable to decrypt or load documents from local storage.');
    } finally {
      setIsLoading(false);
    }
  }, [docRepo, query, category]);

  useFocusEffect(
    useCallback(() => {
      void loadDocuments();
    }, [loadDocuments])
  );

  return {
    documents,
    isLoading,
    error,
    reload: loadDocuments,
  };
}
