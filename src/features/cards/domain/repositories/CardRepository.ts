import { Card, CreateCardInput, UpdateCardInput } from '../entities/Card';

export interface CardRepository {
  getAll(): Promise<Card[]>;
  getById(id: string): Promise<Card | null>;
  create(input: CreateCardInput): Promise<Card>;
  update(id: string, input: UpdateCardInput): Promise<Card | null>;
  delete(id: string): Promise<boolean>;
  deleteAll(): Promise<void>;
}
