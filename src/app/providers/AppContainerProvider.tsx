import React, { createContext, useContext, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { logger } from '@/src/core/logging/logger';
import { LoadingState } from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import { initializeApp } from '../bootstrap/initApp';
import { AppContainer } from '../container/AppContainer';

const AppContainerContext = createContext<AppContainer | null>(null);

interface AppContainerProviderProps {
  children: React.ReactNode;
}

export function AppContainerProvider({ children }: AppContainerProviderProps) {
  const { theme } = useAppTheme();
  const [container, setContainer] = useState<AppContainer | null>(null);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    initializeApp()
      .then((resolved) => {
        if (active) {
          setContainer(resolved);
        }
      })
      .catch(() => {
        logger.error('Bootstrap', 'Failed to initialize local database');
        if (active) {
          setInitError('Unable to open local vault storage.');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (initError) {
    return (
      <View
        style={[
          styles.centered,
          { backgroundColor: theme.colors.background, padding: theme.spacing.xl },
        ]}
      >
        <Text
          style={[
            theme.typography.heading,
            { color: theme.colors.danger, marginBottom: theme.spacing.sm },
          ]}
        >
          Storage Initialization Error
        </Text>
        <Text
          style={[
            theme.typography.body,
            styles.centeredText,
            { color: theme.colors.textSecondary },
          ]}
        >
          {initError}
        </Text>
      </View>
    );
  }

  if (!container) {
    return (
      <View
        style={[styles.centered, { backgroundColor: theme.colors.background }]}
      >
        <LoadingState message="Preparing local storage..." />
      </View>
    );
  }

  return (
    <AppContainerContext.Provider value={container}>
      {children}
    </AppContainerContext.Provider>
  );
}

export function useAppContainer(): AppContainer {
  const ctx = useContext(AppContainerContext);
  if (!ctx) {
    throw new Error('useAppContainer must be used within AppContainerProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredText: {
    textAlign: 'center',
  },
});
