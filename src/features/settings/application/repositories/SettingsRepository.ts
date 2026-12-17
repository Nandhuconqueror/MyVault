export interface AppSettingEntry {
  key: string;
  value: string;
  updatedAt: string;
}

export interface SettingsRepository {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  getAll(): Promise<AppSettingEntry[]>;
  delete(key: string): Promise<boolean>;
  clearAll(): Promise<void>;
}
