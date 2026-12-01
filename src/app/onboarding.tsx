import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ReactNode, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { PressableScale } from '../components/PressableScale';
import { TIERS } from '../engine';
import { ROOM_BG } from '../lib/art';
import { feel, setHapticsEnabled } from '../lib/feel';
import { Profile, PROFILE_DEFAULTS } from '../lib/profile';
import { setPushConsent } from '../lib/push';
import { useStore } from '../lib/store';
import { colors, fonts, formatChips } from '../theme';

/** Number of onboarding screens shown after the age gate on first launch. */
export const ONBOARDING_SCREENS = 10;

function Choice<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; desc?: string; icon?: keyof typeof Ionicons.glyphMap }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={{ gap: 10 }}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <PressableScale
            key={String(o.value)}
            onPress={() => {
              feel.select();
              onChange(o.value);
            }}
            accessibilityLabel={on ? `${o.label}, selected` : o.label}>
            <View style={[styles.choice, on && styles.choiceOn]}>
              {o.icon && <Ionicons name={o.icon} size={22} color={on ? colors.goldSoft : colors.muted} />}
              <View style={{ flex: 1 }}>
                <Text style={[styles.choiceLabel, on && { color: colors.ink }]}>{o.label}</Text>
                {o.desc ? <Text style={styles.choiceDesc}>{o.desc}</Text> : null}
              </View>
              <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? colors.goldSoft : colors.panelBorder} />
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

function YesNo({ value, onChange, yes, no }: { value: boolean; onChange: (v: boolean) => void; yes: string; no: string }) {
  return (
    <Choice
      options={[
        { value: 'yes', label: yes, icon: 'checkmark-circle-outline' },
        { value: 'no', label: no, icon: 'close-circle-outline' },
      ]}
      value={value ? 'yes' : 'no'}
      onChange={v => onChange(v === 'yes')}
    />
  );
}

function Stepper({ value, min, max, onChange, unit }: { value: number; min: number; max: number; onChange: (v: number) => void; unit: string }) {
  const step = (d: number) => {
    const n = Math.min(max, Math.max(min, value + d));
    if (n !== value) {
      feel.select();
      onChange(n);
    }
  };
  return (
    <View style={styles.stepper}>
      <PressableScale onPress={() => step(-1)} disabled={value <= min} accessibilityLabel="Fewer">
        <View style={[styles.stepBtn, value <= min && { opacity: 0.4 }]}>
          <Ionicons name="remove" size={26} color={colors.ink} />
        </View>
      </PressableScale>
      <View style={{ alignItems: 'center', minWidth: 110 }}>
        <Text style={styles.stepValue}>{value}</Text>
        <Text style={styles.stepUnit}>{unit}</Text>
      </View>
      <PressableScale onPress={() => step(1)} disabled={value >= max} accessibilityLabel="More">
        <View style={[styles.stepBtn, value >= max && { opacity: 0.4 }]}>
          <Ionicons name="add" size={26} color={colors.ink} />
        </View>
      </PressableScale>
    </View>
  );
}

export default function Onboarding() {
  const { finishOnboarding } = useStore();
  const [i, setI] = useState(0);
  const [p, setP] = useState<Profile>(PROFILE_DEFAULTS);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP(prev => ({ ...prev, [k]: v }));
  const tiers = TIERS.filter(t => ['silver', 'gold', 'diamond'].includes(t.id));

  const screens: { title: string; sub: string; body: ReactNode }[] = [
    {
      title: 'What should we call you?',
      sub: 'Your nickname greets you in the lobby. It stays on this device.',
      body: (
        <TextInput
          value={p.nickname}
          onChangeText={t => set('nickname', t.slice(0, 18))}
          placeholder="Nickname"
          placeholderTextColor={colors.muted}
          style={styles.input}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          maxLength={18}
          accessibilityLabel="Nickname"
          testID="onb-name"
        />
      ),
    },
    {
      title: 'How well do you know 2 Patti?',
      sub: 'We will suggest the tutorial if you are new.',
      body: (
        <Choice
          value={p.experience}
          onChange={v => set('experience', v)}
          options={[
            { value: 'new', label: 'New to it', desc: 'Show me the basics first', icon: 'school-outline' },
            { value: 'casual', label: 'Played a few times', desc: 'I know the hand rankings', icon: 'happy-outline' },
            { value: 'regular', label: 'Regular player', desc: 'Deal me in', icon: 'trophy-outline' },
          ]}
        />
      ),
    },
    {
      title: 'Your favourite way to play',
      sub: 'This becomes your default game in the lobby.',
      body: (
        <Choice
          value={p.mode}
          onChange={v => set('mode', v)}
          options={[
            { value: 'centre', label: 'Centre card', desc: 'One shared centre card opens after the first betting round', icon: 'albums-outline' },
            { value: 'imaginary', label: 'Imaginary', desc: 'No centre card. Your best third card is picked for you', icon: 'sparkles-outline' },
          ]}
        />
      ),
    },
    {
      title: 'How many seats at your table?',
      sub: 'Fewer seats means more hands for you.',
      body: <Stepper value={p.seats} min={4} max={5} unit="seats" onChange={v => set('seats', v as 4 | 5)} />,
    },
    {
      title: 'Preferred table speed',
      sub: 'How quickly the other players act.',
      body: (
        <Choice
          value={p.speed}
          onChange={v => set('speed', v)}
          options={[
            { value: 'relaxed', label: 'Relaxed', desc: 'Time to watch every move', icon: 'leaf-outline' },
            { value: 'normal', label: 'Normal', desc: 'A natural table pace', icon: 'time-outline' },
            { value: 'fast', label: 'Fast', desc: 'Quick hands, less waiting', icon: 'flash-outline' },
          ]}
        />
      ),
    },
    {
      title: 'Computer player style',
      sub: 'How tough the other players are.',
      body: (
        <Choice
          value={p.difficulty}
          onChange={v => set('difficulty', v)}
          options={[
            { value: 'friendly', label: 'Friendly', desc: 'Loose and forgiving', icon: 'cafe-outline' },
            { value: 'balanced', label: 'Balanced', desc: 'A mix of styles', icon: 'git-compare-outline' },
            { value: 'sharp', label: 'Sharp', desc: 'Tight players who bluff less', icon: 'flame-outline' },
          ]}
        />
      ),
    },
    {
      title: 'Pick your starting table',
      sub: 'We will highlight it in the lobby. Virtual chips only.',
      body: (
        <Choice
          value={p.startTier}
          onChange={v => set('startTier', v)}
          options={tiers.map(t => ({
            value: t.id as Profile['startTier'],
            label: t.name,
            desc: `Ante ${formatChips(t.ante)} · min ${formatChips(t.minToSit)}`,
            icon: 'diamond-outline' as const,
          }))}
        />
      ),
    },
    {
      title: 'Table sounds?',
      sub: 'You can change this any time in Settings.',
      body: <YesNo value={p.sound} onChange={v => set('sound', v)} yes="Sounds on" no="Keep it quiet" />,
    },
    {
      title: 'Vibration?',
      sub: 'Feel the deal, your turn and every win.',
      body: (
        <YesNo
          value={p.haptics}
          onChange={v => {
            set('haptics', v);
            setHapticsEnabled(v);
            if (v) feel.medium();
          }}
          yes="Vibration on"
          no="No vibration"
        />
      ),
    },
    {
      title: 'Daily bonus reminder?',
      sub: 'One notification a day when your free daily chips are ready. No spam. You can turn it off in Settings.',
      body: <YesNo value={p.reminders} onChange={v => set('reminders', v)} yes="Yes, remind me" no="No thanks" />,
    },
  ];

  const last = i === screens.length - 1;
  const s = screens[i];

  const next = () => {
    feel.light();
    if (!last) {
      setI(i + 1);
      return;
    }
    setPushConsent(p.reminders).catch(() => {});
    finishOnboarding({ ...p, nickname: p.nickname.trim() });
  };

  return (
    <View style={styles.root}>
      <Image source={ROOM_BG} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" blurRadius={16} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(12,14,18,0.72)' }]} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom', 'left', 'right']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.progressRow} accessibilityLabel={`Step ${i + 1} of ${screens.length}`}>
            {screens.map((_, k) => (
              <View key={k} style={[styles.dot, k <= i && styles.dotOn]} />
            ))}
          </View>
          <Text style={styles.step}>
            {i + 1} / {screens.length}
          </Text>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>{s.title}</Text>
            <Text style={styles.sub}>{s.sub}</Text>
            <View style={{ marginTop: 18 }}>{s.body}</View>
          </ScrollView>
          <View style={styles.footer}>
            {i > 0 && <Button label="BACK" tone="dark" onPress={() => setI(i - 1)} style={{ flex: 1 }} testID="onb-back" />}
            <Button label={last ? 'FINISH' : i === 0 && !p.nickname.trim() ? 'SKIP' : 'CONTINUE'} onPress={next} style={{ flex: 2 }} testID="onb-next" />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.charcoal },
  progressRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingTop: 10 },
  dot: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.panelBorder },
  dotOn: { backgroundColor: colors.goldSoft },
  step: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted, textAlign: 'right', paddingHorizontal: 20, marginTop: 6 },
  body: { padding: 22, paddingTop: 28, flexGrow: 1 },
  title: { fontFamily: fonts.black, fontSize: 30, color: colors.ink, lineHeight: 36 },
  sub: { fontFamily: fonts.regular, fontSize: 15, color: colors.warm, marginTop: 8, lineHeight: 21 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 16, backgroundColor: 'rgba(24,27,34,0.94)', borderWidth: 1.5, borderColor: colors.panelBorder },
  choiceOn: { backgroundColor: 'rgba(30,122,74,0.55)', borderColor: colors.goldSoft },
  choiceLabel: { fontFamily: fonts.bold, fontSize: 17, color: colors.warm },
  choiceDesc: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 2 },
  input: { fontFamily: fonts.semibold, fontSize: 22, color: colors.ink, backgroundColor: 'rgba(24,27,34,0.94)', borderRadius: 16, borderWidth: 1.5, borderColor: colors.goldDark, paddingHorizontal: 18, paddingVertical: 16 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18, paddingVertical: 12 },
  stepBtn: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.feltHi, borderWidth: 1.5, borderColor: colors.goldSoft },
  stepValue: { fontFamily: fonts.black, fontSize: 56, color: colors.goldSoft, fontVariant: ['tabular-nums'] },
  stepUnit: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted, letterSpacing: 1 },
  footer: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingBottom: 10, paddingTop: 6 },
});
