import { KeyWrappingService, Pbkdf2Sha256Fn } from '../src/domain/sync/KeyWrappingService';
import { resolveSyncConflict } from '../src/domain/sync/SyncConflictResolver';
import { IRandomBytesGenerator } from '../src/domain/vault/types';
import { SubtleAesGcmAdapter } from '../src/infrastructure/crypto/SubtleAesGcmAdapter';

class SeqRng implements IRandomBytesGenerator {
  private seed = 21;
  generateBytes(length: number): Uint8Array {
    const out = new Uint8Array(length);
    for (let i = 0; i < length; i++) out[i] = (this.seed + i) % 256;
    this.seed += 7;
    return out;
  }
}

const nodePbkdf2: Pbkdf2Sha256Fn = async (passphrase, salt, iterations, keyLen) => {
  const nodeCrypto = require('crypto');
  return new Uint8Array(nodeCrypto.pbkdf2Sync(passphrase, salt, iterations, keyLen, 'sha256'));
};

describe('Phase 10 Sync, Key Wrapping & Recovery Security Tests', () => {
  const wrapping = new KeyWrappingService(
    new SubtleAesGcmAdapter(),
    new SeqRng(),
    nodePbkdf2,
    10_000, // fast iterations in unit test
  );

  it('wraps DEK with recovery passphrase, unwraps on new device, and rejects wrong passphrase/userId', async () => {
    const dek = Uint8Array.from({ length: 32 }, (_, i) => (i * 13 + 1) % 256);
    const passphrase = 'correct-horse-battery-staple';

    const envelope = await wrapping.wrapDekWithPassphrase('user-1', 1, dek, passphrase);
    expect(envelope.wrappedDekBase64).toBeTruthy();

    const recovered = await wrapping.unwrapDekWithPassphrase('user-1', envelope, passphrase);
    expect(Array.from(recovered)).toEqual(Array.from(dek));

    await expect(
      wrapping.unwrapDekWithPassphrase('user-1', envelope, 'wrong-passphrase-123'),
    ).rejects.toThrow();

    await expect(
      wrapping.unwrapDekWithPassphrase('user-2', envelope, passphrase),
    ).rejects.toThrow();
  });

  it('detects concurrent sync conflicts without silent data loss', () => {
    const res = resolveSyncConflict(
      {
        id: 'item-1',
        updatedAtUtc: '2026-12-18T10:05:00Z',
        lastSyncedAtUtc: '2026-12-18T10:00:00Z',
        data: { nickname: 'Local Edit' },
      },
      {
        id: 'item-1',
        updatedAtUtc: '2026-12-18T10:04:00Z',
        lastSyncedAtUtc: '2026-12-18T10:00:00Z',
        data: { nickname: 'Remote Edit' },
      },
    );

    expect(res.winner).toBe('local');
    expect(res.hasConflict).toBe(true);
    expect(res.conflictCopy?.data.nickname).toBe('Remote Edit');
  });
});
