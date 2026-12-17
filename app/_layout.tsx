import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as NavigationThemeProvider,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppContainerProvider } from '@/src/app/providers/AppContainerProvider';
import { AppLockProvider } from '@/src/app/providers/AppLockProvider';
import { AppThemeProvider, useAppTheme } from '@/src/shared/theme';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <AppContainerProvider>
          <AppLockProvider>
            <RootLayoutNav />
          </AppLockProvider>
        </AppContainerProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}

function RootLayoutNav() {
  const { resolvedScheme, theme } = useAppTheme();

  const navigationTheme = {
    ...(resolvedScheme === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(resolvedScheme === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.textPrimary,
      border: theme.colors.border,
      primary: theme.colors.primary,
    },
  };

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={resolvedScheme === 'dark' ? 'light' : 'dark'} />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="cards/add" options={{ title: 'Add Card' }} />
        <Stack.Screen name="cards/[id]" options={{ title: 'Card Details' }} />
        <Stack.Screen name="documents/index" options={{ title: 'Document Vault' }} />
        <Stack.Screen name="documents/add" options={{ title: 'Add Document' }} />
        <Stack.Screen name="documents/[id]" options={{ title: 'Document Details' }} />
        <Stack.Screen name="payments/add" options={{ title: 'Add Payment' }} />
        <Stack.Screen name="payments/[id]" options={{ title: 'Payment Details' }} />
        <Stack.Screen name="events/add" options={{ title: 'Add Event' }} />
        <Stack.Screen name="events/[id]" options={{ title: 'Event Details' }} />
      </Stack>
    </NavigationThemeProvider>
  );
}
