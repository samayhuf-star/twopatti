// Android is 100% free with ads: no Pro purchase or restore rows; every room lighting is available.
import { StyleSheet, Text, View } from 'react-native';
import { PressableScale } from './PressableScale';
import { ROOM_THEMES } from '../lib/profile';
import { useStore } from '../lib/store';
import { colors, fonts } from '../theme';

export default function SettingsPro() {
  const store = useStore();
  return (
    <>
      <Text style={styles.label}>Room lighting</Text>
      <View style={styles.themes}>
        {ROOM_THEMES.map(t => {
          const on = store.theme === t.id;
          return (
            <PressableScale key={t.id} style={{ flex: 1 }} onPress={() => store.setTheme(t.id)} accessibilityLabel={t.name}>
              <View style={[styles.theme, on && styles.themeOn]}>
                <View style={[styles.swatch, { backgroundColor: t.swatch }]} />
                <Text style={styles.themeText} numberOfLines={1} adjustsFontSizeToFit>
                  {t.name}
                </Text>
              </View>
            </PressableScale>
          );
        })}
      </View>
    </>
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
