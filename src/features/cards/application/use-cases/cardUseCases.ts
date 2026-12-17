import {
  Card,
  CreateCardInput,
  UpdateCardInput,
} from '../../domain/entities/Card';
import { CardRepository } from '../../domain/repositories/CardRepository';

export type CardSortOption = 'recent' | 'name' | 'dueDay';

export async function getCards(
  repo: CardRepository,
  options?: { query?: string; sortBy?: CardSortOption }
): Promise<Card[]> {
  const all = await repo.getAll();
  const normalizedQuery = options?.query?.trim().toLowerCase() ?? '';

  const filtered = normalizedQuery
    ? all.filter((card) => {
        const haystack = [
          card.cardName,
          card.bankName ?? '',
          card.network ?? '',
          card.lastFourDigits ?? '',
          card.cardType,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : all;

  const sortBy = options?.sortBy ?? 'recent';
  return [...filtered].sort((a, b) => {
    if (sortBy === 'name') {
      return a.cardName.localeCompare(b.cardName);
    }
    if (sortBy === 'dueDay') {
      const dueA = a.dueDay ?? 99;
      const dueB = b.dueDay ?? 99;
      return dueA - dueB;
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export async function getCardById(
  repo: CardRepository,
  id: string
): Promise<Card | null> {
  return repo.getById(id);
}

export async function createCard(
  repo: CardRepository,
  input: CreateCardInput
): Promise<Card> {
  return repo.create(input);
}

export async function updateCard(
  repo: CardRepository,
  id: string,
  input: UpdateCardInput
): Promise<Card | null> {
  return repo.update(id, input);
}

export async function deleteCard(
  repo: CardRepository,
  id: string
): Promise<boolean> {
  return repo.delete(id);
}
