import { CardSummary } from '../cards/CardModels';
import { DocumentSummary } from '../documents/DocumentModels';

export interface SafeSearchResult {
  id: string;
  kind: 'Card' | 'Document';
  title: string;
  subtitle: string;
  maskedIdentifier?: string | null;
}

/**
 * Searches only safe metadata (nickname, issuer, category, displayName).
 * Never searches or returns full card numbers or full government document numbers.
 */
export function searchSafeVaultMetadata(
  query: string,
  cards: CardSummary[],
  documents: DocumentSummary[],
): SafeSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return [];
  }

  const results: SafeSearchResult[] = [];

  for (const c of cards) {
    const haystack = `${c.nickname} ${c.issuer} ${c.network} ${c.cardType}`.toLowerCase();
    if (haystack.includes(q)) {
      results.push({
        id: c.vaultItemId,
        kind: 'Card',
        title: c.nickname,
        subtitle: `${c.issuer} • ${c.network}`,
        maskedIdentifier: c.maskedNumber,
      });
    }
  }

  for (const d of documents) {
    const haystack = `${d.displayName} ${d.category}`.toLowerCase();
    if (haystack.includes(q)) {
      results.push({
        id: d.vaultItemId,
        kind: 'Document',
        title: d.displayName,
        subtitle: d.category,
        maskedIdentifier: d.maskedNumber,
      });
    }
  }

  return results;
}
