import React, { useEffect, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Android is free with ads: every feature is unlocked and no purchase UI is shown. iOS is unchanged. */
export const FREE_WITH_ADS = Platform.OS === 'android';

const PUB = 'ca-app-pub-1744216572388334';
/** Production AdMob IDs for 2 Patti (com.samayvashsht.twopatti). */
export const ADMOB_ANDROID = {
  appId: PUB + '~7800522718',
  banner: PUB + '/7126056091',
  interstitial: PUB + '/5812974421',
  rewarded: PUB + '/3450214163',
  appOpen: PUB + '/2137132493',
};


let M = null;
function mod() {
  if (!FREE_WITH_ADS) return null;
  if (M === null) { try { M = require('react-native-google-mobile-ads'); } catch { M = false; } }
  return M || null;
}
function unit(k) { return ADMOB_ANDROID[k]; }

let ready = false; const listeners = new Set();
let inter = null; let interLoaded = false;
let appOpen = null; let appOpenLoaded = false;
let rewarded = null; let rewardedLoaded = false;
let lastFullscreen = Date.now(); const GAP_MS = 120000; let pauses = 0;

function loadInterstitial() {
  const m = mod(); if (!m || !ready) return;
  inter = m.InterstitialAd.createForAdRequest(unit('interstitial')); interLoaded = false;
  inter.addAdEventListener(m.AdEventType.LOADED, () => { interLoaded = true; });
  inter.addAdEventListener(m.AdEventType.CLOSED, () => { lastFullscreen = Date.now(); loadInterstitial(); });
  inter.addAdEventListener(m.AdEventType.ERROR, () => { interLoaded = false; });
  inter.load();
}
function loadAppOpen() {
  const m = mod(); if (!m || !ready) return;
  appOpen = m.AppOpenAd.createForAdRequest(unit('appOpen')); appOpenLoaded = false;
  appOpen.addAdEventListener(m.AdEventType.LOADED, () => { appOpenLoaded = true; });
  appOpen.addAdEventListener(m.AdEventType.CLOSED, () => { lastFullscreen = Date.now(); loadAppOpen(); });
  appOpen.addAdEventListener(m.AdEventType.ERROR, () => { appOpenLoaded = false; });
  appOpen.load();
}
function loadRewarded() {
  const m = mod(); if (!m || !ready) return;
  rewarded = m.RewardedAd.createForAdRequest(unit('rewarded')); rewardedLoaded = false;
  rewarded.addAdEventListener(m.RewardedAdEventType.LOADED, () => { rewardedLoaded = true; });
  rewarded.addAdEventListener(m.AdEventType.CLOSED, () => { lastFullscreen = Date.now(); loadRewarded(); });
  rewarded.addAdEventListener(m.AdEventType.ERROR, () => { rewardedLoaded = false; });
  rewarded.load();
}

/** Firebase Analytics (Android). Safe no-op if the native module is unavailable. */
export async function logEvent(name, params) {
  if (!FREE_WITH_ADS) return;
  try {
    const analytics = require('@react-native-firebase/analytics').default;
    await analytics().logEvent(name, params);
  } catch { /* analytics unavailable */ }
}

export async function initAds() {
  const m = mod(); if (!m || ready) return;
  logEvent('app_open_custom').catch(() => {});
  try {
    const { AdsConsent, AdsConsentStatus } = m;
    try {
      const info = await AdsConsent.requestInfoUpdate();
      if (info.isConsentFormAvailable && info.status === AdsConsentStatus.REQUIRED) await AdsConsent.showForm();
    } catch { /* consent unavailable: continue with default ads */ }
    await m.default().initialize();
    ready = true; loadInterstitial(); loadAppOpen(); loadRewarded(); listeners.forEach((l) => l());
    let prev = AppState.currentState ?? 'active';
    AppState.addEventListener('change', (next) => {
      if (/inactive|background/.test(prev) && next === 'active' && appOpenLoaded && Date.now() - lastFullscreen > GAP_MS * 2) {
        lastFullscreen = Date.now(); try { appOpen.show(); } catch { /* ignore */ }
      }
      prev = next;
    });
  } catch { /* ads stay off until next launch */ }
}

/** Natural pause (end of a hand): shows on every 3rd call and respects a 2 minute gap. */
export function maybeShowInterstitial() {
  if (!ready) return; pauses += 1;
  if (pauses % 3 !== 0 || !interLoaded || Date.now() - lastFullscreen < GAP_MS) return;
  lastFullscreen = Date.now(); try { inter.show(); } catch { /* ignore */ }
}

export function rewardedReady() { return ready && rewardedLoaded; }

export function showRewarded(onReward) {
  const m = mod();
  if (!m || !ready || !rewardedLoaded || !rewarded) return Promise.resolve(false);
  return new Promise((resolve) => {
    let earned = false;
    const offEarned = rewarded.addAdEventListener(m.RewardedAdEventType.EARNED_REWARD, () => { earned = true; try { onReward(); } catch { /* ignore */ } });
    const offClosed = rewarded.addAdEventListener(m.AdEventType.CLOSED, () => {
      try { offEarned?.(); offClosed?.(); } catch { /* ignore */ }
      resolve(earned);
    });
    try { rewarded.show(); } catch { resolve(false); }
  });
}

export function BannerSlot() {
  const insets = useSafeAreaInsets();
  const [, setTick] = useState(0);
  useEffect(() => { const l = () => setTick((n) => n + 1); listeners.add(l); return () => { listeners.delete(l); }; }, []);
  const m = mod(); if (!m || !ready) return null;
  const { BannerAd, BannerAdSize } = m;
  return (
    <View style={{ alignItems: 'center', paddingBottom: insets.bottom }}>
      <BannerAd unitId={unit('banner')} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />
    </View>
  );
}
