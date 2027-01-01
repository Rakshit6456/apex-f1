import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { TYRES, formatLapTime, replayColor, runningOrder, tyreAt } from '../../lib/replay.js';
import { colors, fonts } from '../../theme';
import type { Replay, ReplayDriver, Tyre } from '../../types';

const ROW = 38;

export type Row = {
  driver: ReplayDriver;
  position: number;
  state: 'grid' | 'running' | 'out' | 'dns' | 'finished' | 'classified' | 'unclassified';
  lapsDown?: number;
  change?: number;
};

export function TyreBadge({ tyre }: { tyre: Tyre }) {
  const { letter, color, ink } = TYRES[tyre];
  return (
    <View style={[styles.tyre, { backgroundColor: color }]}>
      <Text style={{ color: ink, fontSize: 11, fontWeight: '900' }}>{letter}</Text>
    </View>
  );
}

function status(row: Row, step: number, stopped: boolean): { text: string; color?: string } {
  const { driver, state, change = 0, lapsDown } = row;
  switch (state) {
    case 'grid': return { text: driver.grid ? `Grid ${driver.grid}` : 'Pit lane' };
    case 'out': return { text: `Out, lap ${driver.positions.length}`, color: colors.down };
    case 'dns': return { text: 'Did not start' };
    case 'finished': return { text: `+${lapsDown} ${lapsDown === 1 ? 'lap' : 'laps'}` };
    case 'unclassified': return { text: 'Not classified' };
    case 'classified':
      if (!change) return { text: '—' };
      return change > 0 ? { text: `▲${change}`, color: colors.up } : { text: `▼${-change}`, color: colors.down };
  }
  // The clock keeps running during a suspension, so that lap time means nothing.
  if (stopped) return { text: 'Red flag', color: colors.accent };
  if (driver.pits.some(pit => pit.lap === step)) return { text: 'Pit stop', color: colors.gold };
  return { text: formatLapTime(driver.times[step - 1]) };
}

export const RunningOrder = memo(function RunningOrder({ replay, step, selected, onSelect }: {
  replay: Replay;
  step: number;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const still = useReducedMotion();
  const rows = new Map((runningOrder(replay, step) as Row[]).map(row => [row.driver.id, row]));
  const final = step > replay.totalLaps;

  return (
    // Rows keep a fixed order here and slide to their positions, so overtakes animate.
    <View style={{ height: ROW * replay.drivers.length }}>
      {replay.drivers.map(driver => {
        const row = rows.get(driver.id)!;
        const lap = Math.min(step, driver.positions.length);
        const tyre = final ? null : tyreAt(driver, lap);
        const stint = driver.stints?.findLast(s => s.from <= Math.max(lap, 1));
        const { text, color } = status(row, step, replay.redFlags.includes(step));
        const gone = row.state === 'out' || row.state === 'dns';
        return (
          <Animated.View
            key={driver.id}
            style={[styles.slot, {
              transform: [{ translateY: (row.position - 1) * ROW }],
              transitionProperty: 'transform',
              transitionDuration: still ? 0 : 300,
            }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: driver.id === selected }}
              accessibilityLabel={`Position ${row.position}, ${driver.name}, ${text}`}
              onPress={() => onSelect(driver.id)}
              style={[styles.row, driver.id === selected && { backgroundColor: 'rgba(255,255,255,0.12)' }, gone && { opacity: 0.55 }]}>
              <Text style={styles.position}>{row.position}</Text>
              <View style={[styles.dot, { backgroundColor: replayColor(driver.teamId) }]} />
              <Text style={styles.code}>{driver.code}</Text>
              <View style={styles.tyreCell}>
                {tyre && stint && <TyreBadge tyre={stint.tyre} />}
                {tyre && tyre.age !== null && <Text style={styles.small}>{tyre.age}</Text>}
              </View>
              <Text style={[styles.status, color ? { color } : null]}>{text}</Text>
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  slot: { position: 'absolute', left: 0, right: 0, top: 0, height: ROW },
  row: { height: ROW - 3, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6, borderRadius: 7 },
  position: { width: 24, textAlign: 'right', color: colors.muted, fontFamily: fonts.bold, fontSize: 18, fontVariant: ['tabular-nums'] },
  dot: { width: 12, height: 12, borderRadius: 6 },
  code: { width: 44, color: colors.text, fontFamily: fonts.bold, fontSize: 19 },
  tyreCell: { width: 52, flexDirection: 'row', alignItems: 'center', gap: 6 },
  tyre: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  small: { color: colors.muted, fontSize: 12, fontVariant: ['tabular-nums'] },
  status: { flex: 1, textAlign: 'right', color: colors.muted, fontSize: 13, fontVariant: ['tabular-nums'] },
});
