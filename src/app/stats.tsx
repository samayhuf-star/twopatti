import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { PressableScale } from '../components/PressableScale';
import { ACHIEVEMENTS } from '../lib/achievements';
import { usePro } from '../lib/pro';
import { useStore } from '../lib/store';
import { colors, fonts, formatChips } from '../theme';

function Tile({ label, value, locked }: { label: string; value: string; locked: boolean }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue}>{locked ? '•••' : value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
      {locked && <Ionicons name="lock-closed" size={14} color={colors.goldDark} style={{ position: 'absolute', top: 10, right: 10 }} />}
    </View>
  );
}

/** Stats and achievements. Hands played and badges are free; the deeper numbers come with Pro. */
export default function Stats() {
  const s = useStore();
  const { isPro } = usePro();
  const locked = !isPro;
  const winRate = s.handsPlayed ? Math.round((s.wins / s.handsPlayed) * 100) : 0;
  const blindRate = s.wins ? Math.round((s.blindWins / s.wins) * 100) : 0;
  const progress: Record<string, [number, number]> = {
    first_win: [Math.min(s.wins, 1), 1],
    ten_hands: [Math.min(s.handsPlayed, 10), 10],
    blind_hero: [Math.min(s.blindWins, 1), 1],
    big_pot: [Math.min(s.biggestPot, 5000), 5000],
    streak_3: [Math.min(s.bestStreak, 3), 3],
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.top}>
        <PressableScale onPress={() => router.back()} accessibilityLabel="Back">
          <View style={styles.iconBtn}>
            <Ionicons name="chevron-back" size={20} color={colors.ink} />
          </View>
        </PressableScale>
        <Text style={styles.title}>Stats</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.grid}>
          <Tile label="Hands played" value={formatChips(s.handsPlayed)} locked={false} />
          <Tile label="Hands won" value={formatChips(s.wins)} locked={false} />
          <Tile label="Win rate" value={`${winRate}%`} locked={locked} />
          <Tile label="Blind wins" value={`${s.blindWins} (${blindRate}%)`} locked={locked} />
          <Tile label="Best streak" value={String(s.bestStreak)} locked={locked} />
          <Tile label="Biggest pot" value={formatChips(s.biggestPot)} locked={locked} />
        </View>
        {locked && <Button label="UNLOCK ADVANCED STATS" onPress={() => router.push('/paywall')} testID="stats-unlock" />}

        <Text style={styles.section}>Achievements</Text>
        {ACHIEVEMENTS.map(a => {
          const done = s.achievements.includes(a.id);
          const [cur, max] = progress[a.id] ?? [0, 1];
          return (
            <View key={a.id} style={[styles.ach, done && { borderColor: colors.goldSoft }]}>
              <Ionicons name={done ? 'ribbon' : 'ribbon-outline'} size={24} color={done ? colors.goldSoft : colors.muted} />
              <View style={{ flex: 1 }}>
                <Text style={styles.achTitle}>{a.title}</Text>
                <Text style={styles.achDesc}>{a.desc}</Text>
                {!done && !locked && (
                  <View style={styles.bar}>
                    <View style={[styles.barFill, { width: `${Math.round((cur / max) * 100)}%` }]} />
                  </View>
                )}
              </View>
              {done && <Ionicons name="checkmark-circle" size={20} color={colors.green} />}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.charcoal },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.panel, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.panelBorder },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
  scroll: { padding: 16, gap: 12, paddingBottom: 48 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48%', flexGrow: 1, backgroundColor: colors.panel, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.panelBorder },
  tileValue: { fontFamily: fonts.black, fontSize: 24, color: colors.goldSoft, fontVariant: ['tabular-nums'] },
  tileLabel: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, marginTop: 2 },
  section: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldSoft, marginTop: 10, letterSpacing: 1 },
  ach: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.panel, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.panelBorder },
  achTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  achDesc: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  bar: { height: 5, borderRadius: 3, backgroundColor: colors.panelBorder, marginTop: 8, overflow: 'hidden' },
  barFill: { height: 5, backgroundColor: colors.feltHi },
});
