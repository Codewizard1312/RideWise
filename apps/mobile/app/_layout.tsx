import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useMobileStore } from '../src/store/mobile-store';

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());
  const markAppResumed = useMobileStore((s) => s.markAppResumed);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        markAppResumed(new Date().toISOString());
      }
    });
    return () => subscription.remove();
  }, [markAppResumed]);

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#4C1D95' },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontWeight: '700' },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ title: 'Sign In' }} />
        <Stack.Screen name="register" options={{ title: 'Create Account' }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="location-picker" options={{ title: 'Select Location' }} />
        <Stack.Screen name="map" options={{ title: 'Delhi NCR Route Map' }} />
        <Stack.Screen name="compare/[searchId]" options={{ title: 'Fare Comparison' }} />
        <Stack.Screen name="ride-details" options={{ title: 'Ride Details' }} />
        <Stack.Screen name="booking-redirect" options={{ title: 'Open Provider App' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
    </QueryClientProvider>
  );
}
