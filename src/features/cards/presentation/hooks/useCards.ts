import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';

import {
  CardSortOption,
  getCards,
} from '../../application/use-cases/cardUseCases';
import { Card } from '../../domain/entities/Card';

export function useCards(query: string, sortBy: CardSortOption) {
  const { cards: cardRepo } = useAppContainer();
  const [cards, setCards] = useState<Card[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCards = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await getCards(cardRepo, { query, sortBy });
      setCards(result);
    } catch {
      logger.error('Wallet', 'Failed to load encrypted cards');
      setError('Unable to decrypt or load cards from local storage.');
    } finally {
      setIsLoading(false);
    }
  }, [cardRepo, query, sortBy]);

  useFocusEffect(
    useCallback(() => {
      void loadCards();
    }, [loadCards])
  );

  return {
    cards,
    isLoading,
    error,
    reload: loadCards,
  };
}
