import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/ui';
import { UpdateNotice } from '../../components/UpdateNotice';
import { colors, fonts } from '../../theme';

const SCREENS = [
  { href: '/more/title-race', name: 'Title race', detail: 'How the points built up, and who can still win' },
  { href: '/more/head-to-head', name: 'Head-to-head', detail: 'Compare two drivers across a season' },
  { href: '/more/replay', name: 'Race replay', detail: 'Watch a race again, lap by lap' },
  { href: '/more/news', name: 'News', detail: 'The latest F1 stories' },
] as const;

export default function More() {
  return (
    <Screen title="More">
      <UpdateNotice />
      {SCREENS.map(({ href, name, detail }) => (
        <Link key={href} href={href} asChild>
          <Pressable accessibilityRole="link" style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{name}</Text>
              <Text style={styles.detail}>{detail}</Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </Pressable>
        </Link>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.line, padding: 16 },
  name: { color: colors.text, fontFamily: fonts.bold, fontSize: 23 },
  detail: { color: colors.muted, fontSize: 14 },
  arrow: { color: colors.muted, fontSize: 26 },
});
