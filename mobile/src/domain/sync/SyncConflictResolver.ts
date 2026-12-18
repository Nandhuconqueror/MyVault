export interface SyncVersionedRecord<T> {
  id: string;
  updatedAtUtc: string;
  lastSyncedAtUtc?: string | null;
  data: T;
}

export interface ConflictResolutionResult<T> {
  winner: 'local' | 'remote';
  hasConflict: boolean;
  resolved: SyncVersionedRecord<T>;
  conflictCopy?: SyncVersionedRecord<T>;
}

/**
 * Resolves offline sync conflicts deterministically while flagging concurrent edits
 * so user data is never silently discarded.
 */
export function resolveSyncConflict<T>(
  local: SyncVersionedRecord<T>,
  remote: SyncVersionedRecord<T>,
): ConflictResolutionResult<T> {
  const localTime = Date.parse(local.updatedAtUtc);
  const remoteTime = Date.parse(remote.updatedAtUtc);
  const lastSyncTime = local.lastSyncedAtUtc ? Date.parse(local.lastSyncedAtUtc) : 0;

  const bothModifiedSinceSync =
    lastSyncTime > 0 && localTime > lastSyncTime && remoteTime > lastSyncTime;

  if (localTime >= remoteTime) {
    return {
      winner: 'local',
      hasConflict: bothModifiedSinceSync,
      resolved: local,
      conflictCopy: bothModifiedSinceSync ? remote : undefined,
    };
  }

  return {
    winner: 'remote',
    hasConflict: bothModifiedSinceSync,
    resolved: remote,
    conflictCopy: bothModifiedSinceSync ? local : undefined,
  };
}
