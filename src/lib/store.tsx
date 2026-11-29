import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { STARTING_CHIPS } from './config';
import { nextDaily } from './daily';
import { setHapticsEnabled } from './feel';
import { unlockedAchievements } from './achievements';
import { setSoundEnabled } from './sound';
import { Difficulty, Experience, Profile, PROFILE_DEFAULTS, RoomTheme, Speed } from './profile';

export type { Difficulty, Experience, Profile, RoomTheme, Speed };

const KEY = 'twopatti.wallet.v1';

interface Saved {
  balance: number;
  ageConfirmed: boolean;
  lastDaily: string | null;
  haptics: boolean;
  handsPlayed: number;
  wins: number;
  blindWins: number;
  biggestPot: number;
  currentStreak: number;
  bestStreak: number;
  achievements: string[];
  /** First-launch onboarding answers. */
  onboarded: boolean;
  profile: Profile;
  /** Pro room lighting. 'classic' is free. */
  theme: RoomTheme;
}

const initial: Saved = {
  balance: STARTING_CHIPS,
  ageConfirmed: false,
  lastDaily: null,
  haptics: true,
  handsPlayed: 0,
  wins: 0,
  blindWins: 0,
  biggestPot: 0,
  currentStreak: 0,
  bestStreak: 0,
  achievements: [],
  onboarded: false,
  profile: PROFILE_DEFAULTS,
  theme: 'classic',
};

interface Store extends Saved {
  ready: boolean;
  confirmAge: () => void;
  setBalance: (n: number) => void;
  claimDaily: () => number;
  setHaptics: (on: boolean) => void;
  countHand: () => void;
  recordWin: (pot: number, blind: boolean) => void;
  recordLoss: () => void;
  /** True right after onboarding finishes, so the lobby opens the paywall once. */
  pendingPaywall: boolean;
  clearPendingPaywall: () => void;
  finishOnboarding: (p: Profile) => void;
  updateProfile: (p: Partial<Profile>) => void;
  setTheme: (t: RoomTheme) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Saved>(initial);
  const [ready, setReady] = useState(false);
  const [pendingPaywall, setPendingPaywall] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(raw => {
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<Saved>;
          const s = { ...initial, ...parsed, profile: { ...PROFILE_DEFAULTS, ...(parsed.profile ?? {}) } } as Saved;
          setHapticsEnabled(s.haptics);
          setSoundEnabled(s.profile.sound);
          setState(s);
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const confirmAge = useCallback(() => setState(s => ({ ...s, ageConfirmed: true })), []);
  const setBalance = useCallback((n: number) => setState(s => (s.balance === n ? s : { ...s, balance: Math.max(0, Math.floor(n)) })), []);
  const claimDaily = useCallback(() => {
    const d = nextDaily(state.lastDaily);
    if (!d.available) return 0;
    setState(s => ({ ...s, balance: s.balance + d.amount, lastDaily: d.today }));
    return d.amount;
  }, [state.lastDaily]);
  const setHaptics = useCallback((on: boolean) => {
    setHapticsEnabled(on);
    setState(s => ({ ...s, haptics: on }));
  }, []);
  const countHand = useCallback(() => setState(s => ({ ...s, handsPlayed: s.handsPlayed + 1 })), []);

  const recordWin = useCallback((pot: number, blind: boolean) => {
    setState(s => {
      const wins = s.wins + 1;
      const blindWins = s.blindWins + (blind ? 1 : 0);
      const biggestPot = Math.max(s.biggestPot, pot);
      const currentStreak = s.currentStreak + 1;
      const bestStreak = Math.max(s.bestStreak, currentStreak);
      const stats = { handsPlayed: s.handsPlayed, wins, blindWins, biggestPot, streak: currentStreak };
      const achievements = unlockedAchievements(stats);
      return { ...s, wins, blindWins, biggestPot, currentStreak, bestStreak, achievements };
    });
  }, []);

  const recordLoss = useCallback(() => {
    setState(s => ({ ...s, currentStreak: 0 }));
  }, []);

  const finishOnboarding = useCallback((p: Profile) => {
    setHapticsEnabled(p.haptics);
    setSoundEnabled(p.sound);
    setState(s => ({ ...s, onboarded: true, profile: p, haptics: p.haptics }));
    setPendingPaywall(true);
  }, []);
  const updateProfile = useCallback((p: Partial<Profile>) => {
    if (p.sound !== undefined) setSoundEnabled(p.sound);
    setState(s => ({ ...s, profile: { ...s.profile, ...p } }));
  }, []);
  const setTheme = useCallback((t: RoomTheme) => setState(s => ({ ...s, theme: t })), []);
  const clearPendingPaywall = useCallback(() => setPendingPaywall(false), []);

  const value = useMemo<Store>(
    () => ({
      ...state,
      ready,
      confirmAge,
      setBalance,
      claimDaily,
      setHaptics,
      countHand,
      recordWin,
      recordLoss,
      pendingPaywall,
      clearPendingPaywall,
      finishOnboarding,
      updateProfile,
      setTheme,
    }),
    [state, ready, confirmAge, setBalance, claimDaily, setHaptics, countHand, recordWin, recordLoss, pendingPaywall, clearPendingPaywall, finishOnboarding, updateProfile, setTheme],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside StoreProvider');
  return v;
}
