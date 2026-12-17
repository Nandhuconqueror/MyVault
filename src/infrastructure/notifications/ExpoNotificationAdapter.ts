import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import {
  NotificationAdapter,
  NotificationPermissionState,
  ScheduleNotificationRequest,
} from './NotificationAdapter';

const ANDROID_CHANNEL_ID = 'myvault-reminders';

export class ExpoNotificationAdapter implements NotificationAdapter {
  private configured = false;

  async configure(): Promise<void> {
    if (this.configured || Platform.OS === 'web') {
      return;
    }

    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
        name: 'MyVault Reminders',
        importance: AndroidImportance.DEFAULT,
      });
    }

    this.configured = true;
  }

  async getPermissionStatus(): Promise<NotificationPermissionState> {
    if (Platform.OS === 'web') {
      return 'denied';
    }
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted) return 'granted';
    if (settings.canAskAgain === false) return 'denied';
    return 'undetermined';
  }

  async requestPermission(): Promise<boolean> {
    if (Platform.OS === 'web') {
      return false;
    }
    await this.configure();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) {
      return true;
    }
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  }

  async scheduleNotification(
    request: ScheduleNotificationRequest
  ): Promise<string> {
    await this.configure();
    return Notifications.scheduleNotificationAsync({
      content: {
        title: request.title,
        body: request.body,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: request.fireAt,
        channelId: Platform.OS === 'android' ? ANDROID_CHANNEL_ID : undefined,
      },
    });
  }

  async cancelNotification(notificationId: string): Promise<void> {
    if (Platform.OS === 'web') return;
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }

  async cancelAllNotifications(): Promise<void> {
    if (Platform.OS === 'web') return;
    await Notifications.cancelAllScheduledNotificationsAsync();
  }
}
