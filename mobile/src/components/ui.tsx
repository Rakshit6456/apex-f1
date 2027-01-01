import { router } from 'expo-router';
import type { ReactNode } from 'react';
import {
  ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme';
import type { Source } from '../types';

// `back` adds a link to the previous screen, for screens opened from More.
export function Screen({ title, back, refreshing = false, onRefresh, children }: {
  title: string;
  back?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  // In a browser the tab bar floats at the top instead of the bottom.
  const top = insets.top + (Platform.OS === 'web' ? 72 : 12);
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: insets.bottom + 96, gap: 12 }}
      refreshControl={onRefresh && <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}>
      {back && (
        <Pressable
          accessibilityRole="button"
          hitSlop={12}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/more'))}
          style={{ alignSelf: 'flex-start' }}>
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
      )}
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      {children}
    </ScrollView>
  );
}

export const Loading = () => <ActivityIndicator color={colors.accent} style={{ marginTop: 48 }} />;

export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[styles.card, style]}>{children}</View>
);

export const Heading = ({ children }: { children: ReactNode }) => (
  <Text accessibilityRole="header" style={styles.heading}>{children}</Text>
);

export const Note = ({ children }: { children: ReactNode }) => <Text style={styles.note}>{children}</Text>;

export function Button({ label, onPress, disabled, primary }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, primary && styles.primary, (pressed || disabled) && { opacity: 0.5 }]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

// Shown in place of content that is missing, with a retry when loading it failed.
export function Message({ title, body, onRetry }: { title: string; body?: string; onRetry?: () => void }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
      <Text style={styles.name}>{title}</Text>
      {body && <Text style={[styles.note, { textAlign: 'center' }]}>{body}</Text>}
      {onRetry && <Button label="Try again" onPress={onRetry} />}
    </Card>
  );
}

export function OfflineNotice({ source }: { source: Source }) {
  // Screens say so themselves when there is nothing at all to show.
  if (source === 'live' || source === 'unavailable') return null;
  return <Text style={styles.notice}>Couldn’t reach the F1 data service. Showing saved data; pull down to retry.</Text>;
}

export function Segments<T extends string | number>({ options, value, onChange }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segments}>
      {options.map(option => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && { backgroundColor: colors.accent }]}>
            <Text style={[styles.segmentText, selected && { color: '#fff' }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function StandingRow({ position, name, detail, points, color }: {
  position: string;
  name: string;
  detail: string;
  points: string;
  color: string;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.position}>{position}</Text>
      <View style={[styles.teamBar, { backgroundColor: color }]} />
      <View style={{ flex: 1 }}>
        <Text style={styles.name} numberOfLines={1}>{name}</Text>
        <Text style={styles.detail} numberOfLines={1}>{detail}</Text>
      </View>
      <Text style={styles.points}>{points}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  title: { color: colors.text, fontFamily: fonts.black, fontSize: 38 },
  back: { color: colors.accent, fontFamily: fonts.bold, fontSize: 19 },
  card: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 8 },
  heading: { color: colors.text, fontFamily: fonts.bold, fontSize: 24, marginTop: 8 },
  note: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  button: { minHeight: 44, paddingHorizontal: 16, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: '#D31400', borderColor: '#D31400' },
  buttonText: { color: '#fff', fontFamily: fonts.bold, fontSize: 17 },
  notice: { color: colors.gold, fontSize: 13, lineHeight: 18 },
  segments: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 10, padding: 4 },
  segment: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  segmentText: { color: colors.muted, fontFamily: fonts.bold, fontSize: 17 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  position: { width: 28, color: colors.muted, fontFamily: fonts.bold, fontSize: 22, fontVariant: ['tabular-nums'] },
  teamBar: { width: 4, height: 34, borderRadius: 2 },
  name: { color: colors.text, fontFamily: fonts.bold, fontSize: 20 },
  detail: { color: colors.muted, fontSize: 13 },
  points: { color: colors.text, fontFamily: fonts.bold, fontSize: 22, fontVariant: ['tabular-nums'] },
});
