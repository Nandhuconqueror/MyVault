import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { searchSafeVaultMetadata } from '../src/domain/vault/VaultSearch';
import { NotificationSettingsScreen } from '../src/features/settings/NotificationSettingsScreen';
import { SecuritySettingsScreen } from '../src/features/settings/SecuritySettingsScreen';
import { HomeDashboardScreen } from '../src/features/vault/HomeDashboardScreen';

describe('Dashboard, Safe Search & Settings', () => {
  it('searchSafeVaultMetadata matches safe metadata and returns masked identifiers only', () => {
    const cards = [
      {
        vaultItemId: 'c1',
        cardType: 'Credit' as const,
        nickname: 'Travel Rewards',
        issuer: 'HDFC',
        network: 'Visa' as const,
        maskedNumber: '•••• 4242',
        lastFour: '4242',
        expiryDisplay: '08/28',
        updatedAt: new Date().toISOString(),
      },
    ];
    const docs = [
      {
        vaultItemId: 'd1',
        category: 'PAN' as const,
        displayName: 'Personal PAN',
        maskedNumber: '•••• 234F',
        attachmentCount: 1,
        updatedAt: new Date().toISOString(),
      },
    ];

    const byIssuer = searchSafeVaultMetadata('hdfc', cards, docs);
    expect(byIssuer).toHaveLength(1);
    expect(byIssuer[0].maskedIdentifier).toBe('•••• 4242');

    const byCategory = searchSafeVaultMetadata('pan', cards, docs);
    expect(byCategory).toHaveLength(1);
    expect(byCategory[0].title).toBe('Personal PAN');
  });

  it('HomeDashboardScreen renders quick actions and upcoming items', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <HomeDashboardScreen
          userName="Nandha"
          upcomingPayments={[
            {
              reminderId: 'r1',
              title: 'Credit Card Bill',
              dueAtUtc: '2026-12-25T09:00:00Z',
              timeZoneId: 'Asia/Kolkata',
              recurrenceRule: 'MONTHLY',
              offsetMinutes: [0],
              status: 'Active',
            },
          ]}
          upcomingOccasions={[
            {
              calendarEventId: 'e1',
              eventType: 'Birthday',
              title: 'Mom Birthday',
              occurrenceDate: '2026-12-28',
              isRecurring: true,
            },
          ]}
          onQuickAddCard={() => {}}
          onQuickAddDocument={() => {}}
          onQuickAddReminder={() => {}}
          onQuickAddEvent={() => {}}
          onOpenSettings={() => {}}
        />,
      );
    });

    const json = JSON.stringify(tree.toJSON());
    expect(json).toContain('Welcome, Nandha');
    expect(json).toContain('Credit Card Bill');
    expect(json).toContain('Mom Birthday');
  });

  it('NotificationSettingsScreen warns when OS permission is disabled', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <NotificationSettingsScreen
          permissionGranted={false}
          initialPaymentEnabled={true}
          initialCalendarEnabled={true}
          onSave={async () => {}}
        />,
      );
    });
    expect(JSON.stringify(tree.toJSON())).toContain('OS notification permission is currently disabled');
  });

  it('SecuritySettingsScreen displays active devices with Revoke action', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <SecuritySettingsScreen
          devices={[
            {
              deviceId: 'dev-1',
              deviceName: 'Pixel 9',
              platform: 'Android',
              pushEnabled: true,
            },
          ]}
          currentDeviceId="dev-1"
          onRevokeDevice={async () => {}}
          onOpenRecovery={() => {}}
          onOpenExportDelete={() => {}}
          onLockVault={() => {}}
        />,
      );
    });
    const json = JSON.stringify(tree.toJSON());
    expect(json).toContain('Pixel 9');
    expect(json).toContain('Revoke');
  });
});
