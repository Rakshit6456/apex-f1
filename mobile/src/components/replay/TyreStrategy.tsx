import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TYRES, replayColor } from '../../lib/replay.js';
import { colors, fonts } from '../../theme';
import type { Replay, Tyre } from '../../types';
import { Note } from '../ui';
import { TyreBadge } from './RunningOrder';

// One bar per driver in finishing order, split into stints and revealed lap by lap.
export const TyreStrategy = memo(function TyreStrategy({ replay, step, selected, onSelect }: {
  replay: Replay;
  step: number;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const { drivers, totalLaps } = replay;
  const percent = (laps: number) => `${(laps / totalLaps) * 100}%` as const;
  const used = (Object.keys(TYRES) as Tyre[]).filter(key => drivers.some(d => d.stints?.some(s => s.tyre === key)));
  if (!used.length) return <Note>Tyre data is not available for this race.</Note>;

  return (
    <View style={{ gap: 4 }}>
      <View style={styles.legend}>
        {used.map(key => (
          <View key={key} style={styles.legendItem}>
            <TyreBadge tyre={key} />
            <Text style={styles.small}>{TYRES[key].name}</Text>
          </View>
        ))}
      </View>
      {[...drivers].sort((a, b) => a.finish - b.finish).map(driver => (
        <Pressable
          key={driver.id}
          accessibilityRole="button"
          accessibilityLabel={`${driver.name}: ${driver.stints?.map(s => `${TYRES[s.tyre].name} laps ${s.from} to ${s.to}`).join(', ') ?? 'no tyre data'}`}
          onPress={() => onSelect(driver.id)}
          style={[styles.row, driver.id === selected && { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
          <View style={[styles.dot, { backgroundColor: replayColor(driver.teamId) }]} />
          <Text style={styles.code}>{driver.code}</Text>
          <View style={styles.bar}>
            {driver.stints?.map(stint => (
              <View
                key={stint.from}
                style={[styles.stint, { left: percent(stint.from - 1), width: percent(stint.to - stint.from + 1), backgroundColor: TYRES[stint.tyre].color }]}>
                <Text style={{ color: TYRES[stint.tyre].ink, fontSize: 11, fontWeight: '900' }} numberOfLines={1}>{TYRES[stint.tyre].letter}</Text>
              </View>
            ))}
            {/* Laps still to come are shaded. */}
            <View style={[styles.ahead, { left: percent(Math.min(step, totalLaps)) }]} />
          </View>
        </Pressable>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginBottom: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  small: { color: colors.muted, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 28, paddingHorizontal: 3, borderRadius: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  code: { width: 36, color: colors.text, fontFamily: fonts.bold, fontSize: 16 },
  bar: { flex: 1, height: 20 },
  stint: { position: 'absolute', top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', borderRadius: 4, borderRightWidth: 2, borderRightColor: colors.card },
  ahead: { position: 'absolute', top: 0, bottom: 0, right: 0, backgroundColor: 'rgba(20,20,20,0.82)' },
});
