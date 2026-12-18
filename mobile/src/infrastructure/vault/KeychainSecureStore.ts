import * as Keychain from 'react-native-keychain';
import { ISecureKeyStore, SecureAccessLevel } from '../../domain/vault/types';

export class KeychainSecureStore implements ISecureKeyStore {
  async setSecret(key: string, value: string, access: SecureAccessLevel): Promise<void> {
    const accessControl =
      access === 'biometric_or_passcode'
        ? Keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE
        : undefined;

    await Keychain.setGenericPassword('myvault', value, {
      service: key,
      accessControl,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }

  async getSecret(key: string, promptTitle?: string): Promise<string | null> {
    const result = await Keychain.getGenericPassword({
      service: key,
      authenticationPrompt: promptTitle
        ? { title: promptTitle, cancel: 'Cancel' }
        : undefined,
    });

    if (!result) {
      return null;
    }
    return result.password;
  }

  async deleteSecret(key: string): Promise<void> {
    await Keychain.resetGenericPassword({ service: key });
  }
}
