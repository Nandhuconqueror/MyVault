import { SymbolView, type SFSymbol } from 'expo-symbols';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/src/shared/theme';

interface EmptyStateProps {
  icon: { ios: SFSymbol; android: string; web: string };
  title: string;
  description: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onActionPress,
}: EmptyStateProps) {
  const { theme } = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.xl,
          gap: theme.spacing.sm,
        },
      ]}
    >
      <View
        style={[
          styles.iconBadge,
          {
            backgroundColor: theme.colors.primarySoft,
            borderRadius: theme.radius.pill,
          },
        ]}
      >
        <SymbolView
          name={icon as never}
          size={26}
          tintColor={theme.colors.primary}
        />
      </View>

      <Text
        style={[
          theme.typography.subheading,
          styles.centeredText,
          { color: theme.colors.textPrimary, marginTop: theme.spacing.xs },
        ]}
      >
        {title}
      </Text>

      <Text
        style={[
          theme.typography.body,
          styles.centeredText,
          { color: theme.colors.textSecondary },
        ]}
      >
        {description}
      </Text>

      {actionLabel && onActionPress ? (
        <Pressable
          onPress={onActionPress}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: theme.colors.primary,
              borderRadius: theme.radius.md,
              marginTop: theme.spacing.sm,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.subheading,
              { color: theme.colors.primaryForeground },
            ]}
          >
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconBadge: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredText: {
    textAlign: 'center',
  },
  button: {
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
});
