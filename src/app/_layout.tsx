import { Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold, Outfit_800ExtraBold, useFonts } from '@expo-google-fonts/outfit';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Paywall from './paywall';
import { shouldGatePaywall } from '../lib/billing';
import { ProProvider, usePro } from '../lib/pro';
import { initPush } from '../lib/push';
import { StoreProvider, useStore } from '../lib/store';
import { colors } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Shell() {
  const { ready, ageConfirmed, onboarded, paywallSeen, markPaywallSeen } = useStore();
  const { isPro, checked } = usePro();
  const [fontsLoaded] = useFonts({ Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold, Outfit_800ExtraBold });
  const offerPending = onboarded && !paywallSeen;
  const waitingForPro = ageConfirmed && offerPending && !checked && !isPro;
  const gate = shouldGatePaywall({ ageConfirmed, onboarded, pendingPaywall: offerPending, purchasesChecked: checked, isPro });

  useEffect(() => {
    if (ready && fontsLoaded && !waitingForPro) SplashScreen.hideAsync().catch(() => {});
  }, [ready, fontsLoaded, waitingForPro]);
  // Never hold the splash for long: hide after a short cap even if fonts are slow.
  useEffect(() => {
    const id = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), 1500);
    return () => clearTimeout(id);
  }, []);
  // OneSignal starts with consent required. A missing or PENDING app id is a no-op.
  useEffect(() => {
    initPush().catch(() => {});
  }, []);
  // Someone who already has Pro should land in the lobby, not on the offer.
  useEffect(() => {
    if (offerPending && checked && isPro) markPaywallSeen();
  }, [offerPending, checked, isPro, markPaywallSeen]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.charcoal }}>
      <StatusBar style="light" />
      {ready && gate && <Paywall onClose={markPaywallSeen} />}
      {ready && !gate && !waitingForPro && (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.charcoal }, animation: 'fade' }}>
          <Stack.Protected guard={!ageConfirmed}>
            <Stack.Screen name="age-gate" />
          </Stack.Protected>
          <Stack.Protected guard={ageConfirmed && !onboarded}>
            <Stack.Screen name="onboarding" />
          </Stack.Protected>
          <Stack.Protected guard={ageConfirmed && onboarded}>
            <Stack.Screen name="index" />
            <Stack.Screen name="table" options={{ gestureEnabled: false }} />
            <Stack.Screen name="rules" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="tutorial" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="settings" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="stats" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="paywall" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }} />
          </Stack.Protected>
        </Stack>
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <ProProvider>
          <Shell />
        </ProProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
