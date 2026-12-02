import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PressableScale } from '../components/PressableScale';
import { AGE_NOTICE, CHIP_DISCLAIMER, PRIVACY_URL, SUPPORT_URL, TERMS_URL } from '../lib/config';
import { usePro } from '../lib/pro';
import { Difficulty, ROOM_THEMES, Speed } from '../lib/profile';
import { setPushConsent } from '../lib/push';
import { useStore } from '../lib/store';
import { colors, fonts } from '../theme';

function Row({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} accessibilityLabel={label}>
      <View style={styles.row}>
        <Text style={styles.rowText}>{label}</Text>
        <Ionicons name="open-outline" size={18} color={colors.muted} />
      </View>
    </PressableScale>
  );
}

function Seg<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.seg}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <PressableScale key={o.value} style={{ flex: 1 }} onPress={() => onChange(o.value)} accessibilityLabel={o.label}>
            <View style={[styles.segItem, on && styles.segOn]}>
              <Text style={[styles.segText, on && { color: colors.ink }]}>{o.label}</Text>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

export default function Settings() {
  const store = useStore();
  const pro = usePro();
  const p = store.profile;
  const [name, setName] = useState(p.nickname);
  const open = (url: string) => WebBrowser.openBrowserAsync(url).catch(() => {});
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.top}>
        <PressableScale onPress={() => router.back()} accessibilityLabel="Back">
          <View style={styles.iconBtn}>
            <Ionicons name="chevron-back" size={20} color={colors.ink} />
          </View>
        </PressableScale>
        <Text style={styles.title}>Settings</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.section}>Pro</Text>
        {pro.isPro ? (
          <Text style={styles.note}>2 Patti Pro is active. Thank you.</Text>
        ) : (
          <PressableScale onPress={() => router.push('/paywall')} accessibilityLabel="Get 2 Patti Pro">
            <View style={[styles.row, { borderColor: colors.goldDark }]}>
              <Text style={[styles.rowText, { color: colors.goldSoft }]}>Get 2 Patti Pro</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.goldSoft} />
            </View>
          </PressableScale>
        )}
        <Text style={styles.label}>Room lighting</Text>
        <View style={styles.themes}>
          {ROOM_THEMES.map(t => {
            const locked = t.pro && !pro.isPro;
            const on = store.theme === t.id;
            return (
              <PressableScale
                key={t.id}
                style={{ flex: 1 }}
                onPress={() => (locked ? router.push('/paywall') : store.setTheme(t.id))}
                accessibilityLabel={locked ? `${t.name}, Pro` : t.name}>
                <View style={[styles.theme, on && !locked && styles.themeOn]}>
                  <View style={[styles.swatch, { backgroundColor: t.swatch }]}>
                    {locked && <Ionicons name="lock-closed" size={14} color={colors.ink} />}
                  </View>
                  <Text style={styles.themeText} numberOfLines={1} adjustsFontSizeToFit>
                    {t.name}
                  </Text>
                </View>
              </PressableScale>
            );
          })}
        </View>
        <PressableScale
          onPress={async () => {
            const ok = await pro.restore();
            Alert.alert(ok ? 'Pro restored' : 'Nothing to restore', ok ? 'Welcome back to 2 Patti Pro.' : 'No earlier Pro purchase was found for this Apple ID.');
          }}
          accessibilityLabel="Restore Purchases">
          <View style={styles.row}>
            <Text style={styles.rowText}>Restore Purchases</Text>
            <Ionicons name="refresh" size={18} color={colors.muted} />
          </View>
        </PressableScale>

        <Text style={styles.section}>Player</Text>
        <TextInput
          value={name}
          onChangeText={t => setName(t.slice(0, 18))}
          onEndEditing={() => store.updateProfile({ nickname: name.trim() })}
          placeholder="Nickname"
          placeholderTextColor={colors.muted}
          style={styles.input}
          maxLength={18}
          accessibilityLabel="Nickname"
        />
        <Text style={styles.label}>Table speed</Text>
        <Seg<Speed>
          value={p.speed}
          onChange={v => store.updateProfile({ speed: v })}
          options={[
            { value: 'relaxed', label: 'Relaxed' },
            { value: 'normal', label: 'Normal' },
            { value: 'fast', label: 'Fast' },
          ]}
        />
        <Text style={styles.label}>Computer players</Text>
        <Seg<Difficulty>
          value={p.difficulty}
          onChange={v => store.updateProfile({ difficulty: v })}
          options={[
            { value: 'friendly', label: 'Friendly' },
            { value: 'balanced', label: 'Balanced' },
            { value: 'sharp', label: 'Sharp' },
          ]}
        />

        <Text style={styles.section}>Feel</Text>
        <View style={styles.row}>
          <Text style={styles.rowText}>Sound</Text>
          <Switch value={p.sound} onValueChange={v => store.updateProfile({ sound: v })} trackColor={{ true: colors.felt }} accessibilityLabel="Sound" />
        </View>
        <View style={styles.row}>
          <Text style={styles.rowText}>Daily bonus reminder</Text>
          <Switch
            value={p.reminders}
            onValueChange={v => {
              store.updateProfile({ reminders: v });
              setPushConsent(v).catch(() => {});
            }}
            trackColor={{ true: colors.felt }}
            accessibilityLabel="Daily bonus reminder"
          />
        </View>
        <View style={styles.row}>
          <Text style={styles.rowText}>Vibration</Text>
          <Switch value={store.haptics} onValueChange={store.setHaptics} trackColor={{ true: colors.felt }} accessibilityLabel="Vibration" />
        </View>
        <Text style={styles.note}>Large animations follow your device’s Reduce Motion setting.</Text>

        <Text style={styles.section}>Legal</Text>
        <Row label="Privacy Policy" onPress={() => open(PRIVACY_URL)} />
        <Row label="Terms of Use" onPress={() => open(TERMS_URL)} />
        <Row label="Support" onPress={() => open(SUPPORT_URL)} />

        <Text style={styles.section}>About</Text>
        <Text style={styles.note}>{AGE_NOTICE}</Text>
        <Text style={styles.note}>{CHIP_DISCLAIMER}</Text>
        <Text style={styles.note}>Your chips and settings are stored only on this device. Hands played: {store.handsPlayed}.</Text>
        <Text style={styles.note}>
          2 Patti {Constants.expoConfig?.version ?? ''}. © 2026 Samay Vashsht.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.charcoal },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.panel, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.panelBorder },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
  scroll: { padding: 16, gap: 10, paddingBottom: 48 },
  section: { fontFamily: fonts.bold, fontSize: 14, color: colors.goldSoft, marginTop: 14, letterSpacing: 1 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.panel, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14, borderWidth: 1, borderColor: colors.panelBorder },
  rowText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted, marginTop: 4 },
  input: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink, backgroundColor: colors.panel, borderRadius: 12, borderWidth: 1, borderColor: colors.panelBorder, paddingHorizontal: 14, paddingVertical: 14 },
  seg: { flexDirection: 'row', backgroundColor: colors.panel, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: colors.panelBorder, gap: 4 },
  segItem: { paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  segOn: { backgroundColor: colors.feltHi, borderWidth: 1, borderColor: colors.goldSoft },
  segText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.muted },
  themes: { flexDirection: 'row', gap: 8 },
  theme: { alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.panelBorder },
  themeOn: { borderColor: colors.goldSoft, borderWidth: 2 },
  swatch: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.goldDark },
  themeText: { fontFamily: fonts.medium, fontSize: 12, color: colors.ink, paddingHorizontal: 4 },
  note: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, lineHeight: 19 },
});
