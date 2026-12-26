// iOS advanced-stats lock. Moved out of src/app/stats.tsx unchanged so Android can unlock it.
import { router } from 'expo-router';
import { Button } from './Button';
import { usePro } from '../lib/pro';

export function useStatsLocked(): boolean {
  const { isPro } = usePro();
  return !isPro;
}

export function StatsUnlockButton({ locked }: { locked: boolean }) {
  if (!locked) return null;
  return <Button label="UNLOCK ADVANCED STATS" onPress={() => router.push('/paywall')} testID="stats-unlock" />;
}
