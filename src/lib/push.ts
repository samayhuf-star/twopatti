// OneSignal push for the optional daily-bonus reminder. Consent is required before OneSignal
// sends or collects anything: the player opts in on the onboarding "Daily reminder" screen
// (or later in Settings), and the choice is stored on this device. Default is off.
// If EXPO_PUBLIC_ONESIGNAL_APP_ID is empty or PENDING, push is skipped entirely.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const KEY = 'twopatti.push.consent.v1';
let started = false;

function appId(): string {
  const id = (process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID ?? '').trim();
  return id && id.toUpperCase() !== 'PENDING' ? id : '';
}

type OneSignalModule = typeof import('react-native-onesignal');
function sdk(): OneSignalModule['OneSignal'] | null {
  if (Platform.OS === 'web') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('react-native-onesignal') as OneSignalModule).OneSignal;
  } catch {
    return null;
  }
}

/** Start OneSignal with consent required. Safe to call more than once. */
export async function initPush() {
  if (started || !appId()) return;
  const OneSignal = sdk();
  if (!OneSignal) return;
  try {
    OneSignal.setConsentRequired(true);
    OneSignal.initialize(appId());
    started = true;
    if ((await AsyncStorage.getItem(KEY)) === '1') OneSignal.setConsentGiven(true);
  } catch {
    // push is optional: never block the game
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
