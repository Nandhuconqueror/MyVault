import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

import { BiometricAdapter } from './BiometricAdapter';

export class ExpoBiometricAdapter implements BiometricAdapter {
  async isAvailable(): Promise<boolean> {
    if (Platform.OS === 'web') {
      return false;
    }

    const [hasHardware, enrolledLevel] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.getEnrolledLevelAsync(),
    ]);

    return (
      hasHardware &&
      enrolledLevel !== LocalAuthentication.SecurityLevel.NONE
    );
  }

  async authenticate(promptMessage: string): Promise<boolean> {
    if (Platform.OS === 'web') {
      return false;
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      disableDeviceFallback: false,
      cancelLabel: 'Cancel',
    });

    return result.success;
  }
}
