import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatMaskedCardNumber } from '@/src/features/cards/domain/rules/cardFormatting';
import { useDashboard } from '@/src/features/dashboard/presentation/hooks/useDashboard';
import {
  Card,
  EmptyState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
} from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

interface QuickStatProps {
  label: string;
  value: number;
}

function QuickStat({ label, value }: QuickStatProps) {
  const { theme } = useAppTheme();

  return (
    <Card style={styles.statCard}>
      <Text style={[theme.typography.title, { color: theme.colors.textPrimary }]}>
        {value}
      </Text>
      <Text
        style={[
          theme.typography.caption,
          { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
        ]}
      >
        {label}
      </Text>
    </Card>
  );
}

function formatMinorInr(amountMinor: number | null, currency: string): string {
  if (amountMinor === null) return 'Amount unset';
  const major = (amountMinor / 100).toFixed(2);
  return `${currency} ${major}`;
}

export function DashboardScreen() {
  const { theme } = useAppTheme();
  const { summary, isLoading, error } = useDashboard();

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState message="Loading your vault summary..." />
      </ScreenContainer>
    );
  }

  if (error || !summary) {
    return (
      <ScreenContainer>
        <EmptyState
          icon={{ ios: 'exclamationmark.shield', android: 'error', web: 'error' }}
          title="Unable to load summary"
          description={error ?? 'Vault data is currently unavailable.'}
        />
      </ScreenContainer>
    );
  }

  const hasAnyActivity =
    summary.recentCards.length > 0 ||
    summary.upcomingPayments.length > 0 ||
    summary.expiringDocuments.length > 0 ||
    summary.upcomingEvents.length > 0;

  return (
    <ScreenContainer>
      <View style={styles.headerBlock}>
        <Text style={[theme.typography.title, { color: theme.colors.textPrimary }]}>
          MyVault
        </Text>
        <Text
          style={[
            theme.typography.body,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
          ]}
        >
          Private, offline-first personal organizer
        </Text>
      </View>

      <View style={[styles.statsGrid, { gap: theme.spacing.sm }]}>
        <QuickStat label="Cards" value={summary.cardCount} />
        <QuickStat label="Due Bills" value={summary.pendingPaymentCount} />
        <QuickStat label="Expiring Docs" value={summary.expiringDocumentCount} />
      </View>

      <SectionHeader title="Quick Actions" />

      <View style={[styles.quickActionsRow, { gap: theme.spacing.sm }]}>
        <Pressable
          onPress={() => router.push('/cards/add')}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.quickAction,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.md,
              padding: theme.spacing.md,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <SymbolView
            name={{ ios: 'plus.circle', android: 'add_circle', web: 'add_circle' }}
            size={22}
            tintColor={theme.colors.primary}
          />
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textPrimary, marginTop: theme.spacing.xs },
            ]}
          >
            Add Card
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(tabs)/wallet')}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.quickAction,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.md,
              padding: theme.spacing.md,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <SymbolView
            name={{ ios: 'creditcard', android: 'credit_card', web: 'credit_card' }}
            size={22}
            tintColor={theme.colors.primary}
          />
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textPrimary, marginTop: theme.spacing.xs },
            ]}
          >
            Wallet
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(tabs)/payments')}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.quickAction,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.md,
              padding: theme.spacing.md,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <SymbolView
            name={{
              ios: 'indianrupeesign.circle',
              android: 'payments',
              web: 'payments',
            }}
            size={22}
            tintColor={theme.colors.primary}
          />
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textPrimary, marginTop: theme.spacing.xs },
            ]}
          >
            Payments
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(tabs)/calendar')}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.quickAction,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.md,
              padding: theme.spacing.md,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <SymbolView
            name={{ ios: 'calendar', android: 'calendar_today', web: 'calendar_today' }}
            size={22}
            tintColor={theme.colors.primary}
          />
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textPrimary, marginTop: theme.spacing.xs },
            ]}
          >
            Calendar
          </Text>
        </Pressable>
      </View>

      {!hasAnyActivity ? (
        <EmptyState
          icon={{ ios: 'lock.shield', android: 'shield', web: 'shield' }}
          title="Your vault is empty"
          description="Add a card in Wallet to get started. Payments, expiring documents, and upcoming events will appear here."
          actionLabel="Add First Card"
          onActionPress={() => router.push('/cards/add')}
        />
      ) : null}

      {summary.recentCards.length > 0 ? (
        <>
          <SectionHeader
            title="Wallet Cards"
            actionLabel="View All"
            onActionPress={() => router.push('/(tabs)/wallet')}
          />
          <View style={{ gap: theme.spacing.sm }}>
            {summary.recentCards.map((card) => (
              <Pressable
                key={card.id}
                onPress={() =>
                  router.push({
                    pathname: '/cards/[id]',
                    params: { id: card.id },
                  })
                }
              >
                <Card>
                  <View style={styles.previewRow}>
                    <Text
                      style={[
                        theme.typography.subheading,
                        { color: theme.colors.textPrimary },
                      ]}
                    >
                      {card.cardName}
                    </Text>
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      {formatMaskedCardNumber(card.lastFourDigits)}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      {summary.upcomingPayments.length > 0 ? (
        <>
          <SectionHeader
            title="Upcoming Payments"
            actionLabel="Payments"
            onActionPress={() => router.push('/(tabs)/payments')}
          />
          <View style={{ gap: theme.spacing.sm }}>
            {summary.upcomingPayments.map((payment) => (
              <Card key={payment.id}>
                <View style={styles.previewRow}>
                  <Text
                    style={[
                      theme.typography.subheading,
                      { color: theme.colors.textPrimary, flex: 1 },
                    ]}
                  >
                    {payment.title}
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.primary },
                    ]}
                  >
                    {formatMinorInr(payment.amountMinor, payment.currency)}
                  </Text>
                </View>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textMuted, marginTop: 4 },
                  ]}
                >
                  Due {payment.dueDate}
                </Text>
              </Card>
            ))}
          </View>
        </>
      ) : null}

      {summary.expiringDocuments.length > 0 ? (
        <>
          <SectionHeader title="Documents Nearing Expiry" />
          <View style={{ gap: theme.spacing.sm }}>
            {summary.expiringDocuments.map((doc) => (
              <Card key={doc.id}>
                <View style={styles.previewRow}>
                  <Text
                    style={[
                      theme.typography.subheading,
                      { color: theme.colors.textPrimary, flex: 1 },
                    ]}
                  >
                    {doc.title}
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.warning },
                    ]}
                  >
                    Exp {doc.expiryDate}
                  </Text>
                </View>
              </Card>
            ))}
          </View>
        </>
      ) : null}

      {summary.upcomingEvents.length > 0 ? (
        <>
          <SectionHeader
            title="Upcoming Events"
            actionLabel="Calendar"
            onActionPress={() => router.push('/(tabs)/calendar')}
          />
          <View style={{ gap: theme.spacing.sm }}>
            {summary.upcomingEvents.map((ev) => (
              <Card key={ev.id}>
                <View style={styles.previewRow}>
                  <Text
                    style={[
                      theme.typography.subheading,
                      { color: theme.colors.textPrimary, flex: 1 },
                    ]}
                  >
                    {ev.title}
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    {ev.eventDate}
                  </Text>
                </View>
              </Card>
            ))}
          </View>
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerBlock: {
    paddingTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
  },
  statCard: {
    flex: 1,
  },
  quickActionsRow: {
    flexDirection: 'row',
  },
  quickAction: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
