export type NotificationPermissionState =
  | 'granted'
  | 'denied'
  | 'undetermined';

export interface ScheduleNotificationRequest {
  title: string;
  body: string;
  fireAt: Date;
}

export interface NotificationAdapter {
  configure(): Promise<void>;
  getPermissionStatus(): Promise<NotificationPermissionState>;
  requestPermission(): Promise<boolean>;
  scheduleNotification(request: ScheduleNotificationRequest): Promise<string>;
  cancelNotification(notificationId: string): Promise<void>;
  cancelAllNotifications(): Promise<void>;
}
