// OneSignal push for the optional daily-bonus reminder. Consent is required before OneSignal
// sends or collects anything: the player opts in on the onboarding reminder screen (or later in
// Settings). If the app id is missing or still PENDING, push is skipped and the app runs normally.
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { resolveOneSignalAppId } from './billing';

const KEY = 'twopatti.push.consent.v1';
let started = false;

function appId(): string {
  const extra = (Constants.expoConfig?.extra as { oneSignalAppId?: unknown } | undefined)?.oneSignalAppId;
  return resolveOneSignalAppId(process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID, extra);
}

type OneSignalModule = typeof import('react-native-onesignal');
function sdk(): OneSignalModule['OneSignal'] | null {
  if (Platform.OS === 'web' || !appId()) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('react-native-onesignal') as OneSignalModule).OneSignal;
  } catch {
    return null;
  }
}

/** Start OneSignal with consent required. Does nothing until a real app id is configured. */
export async function initPush() {
  const id = appId();
  if (started || !id) return;
  const OneSignal = sdk();
  if (!OneSignal) return;
  try {
    OneSignal.setConsentRequired(true);
    OneSignal.initialize(id);
    started = true;
    if ((await AsyncStorage.getItem(KEY)) === '1') OneSignal.setConsentGiven(true);
  } catch {
    // Push is optional. A missing native module never blocks the game.
  }
}

/** Record the player's reminder choice. Asks iOS for permission only when they said yes. */
export async function setPushConsent(given: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, given ? '1' : '0');
    if (!started) await initPush();
    const OneSignal = sdk();
    if (!started || !OneSignal) return;
    OneSignal.setConsentGiven(given);
    if (given) await OneSignal.Notifications.requestPermission(true);
  } catch {
    // ignore
  }
}
