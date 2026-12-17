import { DatabaseClient } from '../connection/DatabaseClient';

export interface Migration {
  version: number;
  name: string;
  up(db: DatabaseClient): Promise<void>;
}
