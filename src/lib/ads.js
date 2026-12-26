/** Default (iOS / non-ads platform) build: no ads. Android has its own platform file. */
export const FREE_WITH_ADS = false;
export async function initAds() {}
export function maybeShowInterstitial() {}
export function rewardedReady() { return false; }
export async function showRewarded(_onReward) { return false; }
export async function logEvent(_name, _params) {}
export function BannerSlot() { return null; }
