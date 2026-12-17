import { DatabaseClient } from '../connection/DatabaseClient';
import { Migration } from './types';

export const migration001InitialSchema: Migration = {
  version: 1,
  name: '001_initial_schema',
  async up(db: DatabaseClient): Promise<void> {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS cards (
        id TEXT PRIMARY KEY NOT NULL,
        cardName TEXT NOT NULL,
        bankName TEXT,
        cardType TEXT NOT NULL CHECK (cardType IN ('credit', 'debit')),
        network TEXT,
        lastFourDigits TEXT,
        expiryMonth INTEGER CHECK (expiryMonth IS NULL OR (expiryMonth >= 1 AND expiryMonth <= 12)),
        expiryYear INTEGER,
        billingDay INTEGER CHECK (billingDay IS NULL OR (billingDay >= 1 AND billingDay <= 31)),
        dueDay INTEGER CHECK (dueDay IS NULL OR (dueDay >= 1 AND dueDay <= 31)),
        notes TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS documents (
        id TEXT PRIMARY KEY NOT NULL,
        documentType TEXT NOT NULL,
        title TEXT NOT NULL,
        issuer TEXT,
        maskedReference TEXT,
        issueDate TEXT,
        expiryDate TEXT,
        encryptedFilePath TEXT,
        mimeType TEXT,
        notes TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        payee TEXT,
        amountMinor INTEGER,
        currency TEXT NOT NULL DEFAULT 'INR',
        dueDate TEXT NOT NULL,
        recurrence TEXT NOT NULL CHECK (recurrence IN ('none', 'weekly', 'monthly', 'quarterly', 'yearly')),
        status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'skipped')),
        notes TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS payment_history (
        id TEXT PRIMARY KEY NOT NULL,
        paymentId TEXT NOT NULL,
        amountMinor INTEGER NOT NULL,
        paidDate TEXT NOT NULL,
        notes TEXT,
        createdAt TEXT NOT NULL,
        FOREIGN KEY (paymentId) REFERENCES payments(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        eventType TEXT NOT NULL,
        eventDate TEXT NOT NULL,
        repeatsYearly INTEGER NOT NULL CHECK (repeatsYearly IN (0, 1)),
        notes TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS reminders (
        id TEXT PRIMARY KEY NOT NULL,
        referenceType TEXT NOT NULL CHECK (referenceType IN ('payment', 'document', 'event')),
        referenceId TEXT NOT NULL,
        offsetDays INTEGER NOT NULL,
        hour INTEGER NOT NULL CHECK (hour >= 0 AND hour <= 23),
        minute INTEGER NOT NULL CHECK (minute >= 0 AND minute <= 59),
        enabled INTEGER NOT NULL CHECK (enabled IN (0, 1)),
        notificationId TEXT,
        createdAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_documents_expiry ON documents(expiryDate);
      CREATE INDEX IF NOT EXISTS idx_payments_due_status ON payments(dueDate, status);
      CREATE INDEX IF NOT EXISTS idx_payment_history_payment ON payment_history(paymentId);
      CREATE INDEX IF NOT EXISTS idx_events_date ON events(eventDate);
      CREATE INDEX IF NOT EXISTS idx_reminders_ref ON reminders(referenceType, referenceId);
    `);
  },
};
