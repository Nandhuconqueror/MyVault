import React from 'react';
import { Text, View } from 'react-native';

import {
  Card,
  EmptyState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
} from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

export function WalletScreen() {
  const { theme } = useAppTheme();
  const isLoading = false;

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState message="Loading wallet..." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View>
        <Text style={[theme.typography.title, { color: theme.colors.textPrimary }]}>
          Wallet & Docs
        </Text>
        <Text
          style={[
            theme.typography.body,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
          ]}
        >
          Masked card references and encrypted identity documents
        </Text>
      </View>

      <SectionHeader title="Payment Cards" />
      <EmptyState
        icon={{ ios: 'creditcard', android: 'credit_card', web: 'credit_card' }}
        title="No cards added yet"
        description="Store masked card references, billing cycles, and due days locally. CVV, PIN, and OTPs are never collected."
      />

      <SectionHeader title="Document Vault" />
      <Card elevated>
        <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
          Encrypted Document Storage
        </Text>
        <Text
          style={[
            theme.typography.body,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
          ]}
        >
          Aadhaar, PAN, Driving Licence, Passport, RC, Insurance, and PUC files will be encrypted at rest before saving to device storage.
        </Text>
      </Card>
    </ScreenContainer>
  );
}
