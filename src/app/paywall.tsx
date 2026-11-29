import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { PressableScale } from '../components/PressableScale';
import { ROOM_BG } from '../lib/art';
import { PRIVACY_URL, TERMS_URL } from '../lib/config';
import { feel } from '../lib/feel';
import { Plan, PLANS, usePro } from '../lib/pro';
import { colors, fonts } from '../theme';

const PERKS: { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [
  { icon: 'color-palette-outline', text: 'Three extra room lighting themes: Royal Blue, Ruby Lounge, Midnight' },
  { icon: 'stats-chart-outline', text: 'Advanced stats: win rate, blind wins, best streak, biggest pot' },
  { icon: 'ribbon-outline', text: 'Achievement progress for every badge' },
  { icon: 'heart-outline', text: 'Support an independent card game' },
];

export default function Paywall() {
  const pro = usePro();
  const [sel, setSel] = useState<Plan>(PLANS[2]);
  const [busy, setBusy] = useState(false);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const open = (url: string) => WebBrowser.openBrowserAsync(url).catch(() => {});

  const buy = async () => {
    setBusy(true);
    const r = await pro.purchase(sel);
    setBusy(false);
    if (r === 'ok') {
      feel.success();
      close();
    } else if (r === 'unavailable') {
      Alert.alert('Store not available', 'Purchases cannot be reached right now. Please try again later.');
    } else if (r === 'error') {
      Alert.alert('Purchase not completed', 'Nothing was charged. Please try again.');
    }
  };

  const restore = async () => {
    setBusy(true);
    const ok = await pro.restore();
    setBusy(false);
    if (ok) {
      feel.success();
      Alert.alert('Pro restored', 'Welcome back to 2 Patti Pro.');
      close();
    } else {
      Alert.alert('Nothing to restore', 'No earlier Pro purchase was found for this Apple ID.');
    }
  };

  const cta = sel.trial ? 'START 7-DAY FREE TRIAL' : 'UNLOCK PRO FOREVER';
  const fine = sel.trial
    ? `7-day free trial, then ${pro.priceFor(sel)}${sel.period}. Renews automatically until cancelled. Cancel any time in your Apple ID settings at least 24 hours before the period ends.`
    : `${pro.priceFor(sel)} once. No subscription.`;

  return (
    <View style={styles.root}>
      <Image source={ROOM_BG} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" blurRadius={18} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(12,14,18,0.78)' }]} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.top}>
          <PressableScale onPress={close} accessibilityLabel="Close" testID="paywall-close">
            <View style={styles.close}>
              <Ionicons name="close" size={22} color={colors.ink} />
            </View>
          </PressableScale>
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.word}>2 PATTI PRO</Text>
          <Text style={styles.tag}>Make the table yours</Text>

          <View style={styles.perks}>
            {PERKS.map(p => (
              <View key={p.text} style={styles.perk}>
                <Ionicons name={p.icon} size={20} color={colors.goldSoft} />
                <Text style={styles.perkText}>{p.text}</Text>
              </View>
            ))}
          </View>

          <View style={{ gap: 10 }}>
            {PLANS.map(p => {
              const on = p.key === sel.key;
              return (
                <PressableScale key={p.key} onPress={() => setSel(p)} accessibilityLabel={`${p.title} ${pro.priceFor(p)} ${p.period}`} testID={`plan-${p.key}`}>
                  <View style={[styles.plan, on && styles.planOn]}>
                    <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? colors.goldSoft : colors.panelBorder} />
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={styles.planTitle}>{p.title}</Text>
                        {p.key === 'annual' && (
                          <View style={styles.badge}>
                            <Text style={styles.badgeText}>BEST VALUE</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.planSub}>{p.trial ? '7-day free trial' : 'One-time purchase'}</Text>
                    </View>
                    <Text style={styles.price}>
                      {pro.priceFor(p)}
                      <Text style={styles.period}> {p.period}</Text>
                    </Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>

          <Button label={busy ? '' : cta} onPress={busy ? undefined : buy} style={{ marginTop: 6 }} testID="paywall-buy" />
          {busy && <ActivityIndicator color={colors.goldSoft} style={{ marginTop: -40, marginBottom: 14 }} />}
          <Text style={styles.fine}>{fine}</Text>
          <Text style={styles.fine}>Pro is cosmetic and stats only. It does not include chips and never changes any hand. Chips cannot be bought.</Text>

          <View style={styles.links}>
            <PressableScale onPress={restore} accessibilityLabel="Restore purchases">
              <Text style={styles.link}>Restore</Text>
            </PressableScale>
            <Text style={styles.sep}>·</Text>
            <PressableScale onPress={() => open(TERMS_URL)} accessibilityLabel="Terms of Use">
              <Text style={styles.link}>Terms of Use</Text>
            </PressableScale>
            <Text style={styles.sep}>·</Text>
            <PressableScale onPress={() => open(PRIVACY_URL)} accessibilityLabel="Privacy Policy">
              <Text style={styles.link}>Privacy Policy</Text>
            </PressableScale>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.charcoal },
  top: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 16, paddingTop: 4 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(24,27,34,0.9)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.panelBorder },
  scroll: { paddingHorizontal: 20, paddingBottom: 30, gap: 14 },
  word: { fontFamily: fonts.black, fontSize: 38, color: colors.ink, textAlign: 'center', letterSpacing: 2 },
  tag: { fontFamily: fonts.medium, fontSize: 15, color: colors.goldSoft, textAlign: 'center', marginTop: -8 },
  perks: { backgroundColor: 'rgba(24,27,34,0.92)', borderRadius: 16, padding: 16, gap: 12, borderWidth: 1, borderColor: colors.goldDark },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  perkText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.ink, lineHeight: 19 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingHorizontal: 14, borderRadius: 16, backgroundColor: 'rgba(24,27,34,0.94)', borderWidth: 1.5, borderColor: colors.panelBorder },
  planOn: { backgroundColor: 'rgba(30,122,74,0.5)', borderColor: colors.goldSoft },
  planTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  planSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.warm, marginTop: 2 },
  badge: { backgroundColor: colors.gold, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { fontFamily: fonts.bold, fontSize: 10, color: colors.black, letterSpacing: 0.6 },
  price: { fontFamily: fonts.bold, fontSize: 18, color: colors.goldSoft, fontVariant: ['tabular-nums'] },
  period: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  fine: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, textAlign: 'center', lineHeight: 17 },
  links: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 4 },
  link: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink, textDecorationLine: 'underline', paddingVertical: 8 },
  sep: { color: colors.muted },
});
