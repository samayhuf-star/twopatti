// Route wrapper. The Pro offer lives in src/screens/PaywallView; Android resolves PaywallView.android.tsx
// (no offer), so the iOS paywall code and strings are not bundled on Android.
export { default } from '../screens/PaywallView';
