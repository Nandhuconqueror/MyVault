import {
  CreateReminderInput,
  Reminder,
  ReminderReferenceType,
  UpdateReminderInput,
} from '../entities/Reminder';

export interface ReminderRepository {
  getAll(): Promise<Reminder[]>;
  getById(id: string): Promise<Reminder | null>;
  getByReference(
    referenceType: ReminderReferenceType,
    referenceId: string
  ): Promise<Reminder[]>;
  create(input: CreateReminderInput): Promise<Reminder>;
  update(id: string, input: UpdateReminderInput): Promise<Reminder | null>;
  delete(id: string): Promise<boolean>;
  deleteByReference(
    referenceType: ReminderReferenceType,
    referenceId: string
  ): Promise<void>;
  deleteAll(): Promise<void>;
}
