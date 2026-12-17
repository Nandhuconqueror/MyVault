import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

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
  value: string;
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

export function DashboardScreen() {
  const { theme } = useAppTheme();
  const isLoading = false;

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState message="Loading your vault summary..." />
      </ScreenContainer>
    );
  }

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
        <QuickStat label="Upcoming Bills" value="0" />
        <QuickStat label="Expiring Docs" value="0" />
        <QuickStat label="Upcoming Events" value="0" />
      </View>

      <SectionHeader
        title="Quick Navigation"
        actionLabel="Settings"
        onActionPress={() => router.push('/(tabs)/settings')}
      />

      <View style={[styles.quickActionsRow, { gap: theme.spacing.sm }]}>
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

      <SectionHeader title="Upcoming Activity" />

      <EmptyState
        icon={{ ios: 'lock.shield', android: 'shield', web: 'shield' }}
        title="Your vault is ready"
        description="Upcoming payments, expiring documents, and special dates will appear here once local storage is connected in the next phase."
      />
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
});
