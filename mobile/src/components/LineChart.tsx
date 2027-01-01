import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '../theme';
import { niceStep } from '../utils/chart.js';

export type Series = { id: string; name: string; color: string; history: number[] };

const HEIGHT = 260;
const MARGIN = { top: 12, bottom: 26, left: 36, right: 12 };

// Points by round. Touching the chart picks the round listed below it; until then the
// latest round drawn is listed. detail adds text after a name for that round.
export function LineChart({ rounds, series, drawnTo = rounds.length - 1, detail }: {
  rounds: { round: number; name: string }[];
  series: Series[];
  drawnTo?: number;
  detail?: (id: string, index: number) => string;
}) {
  const [width, setWidth] = useState(0);
  const [touched, setTouched] = useState<number | null>(null);

  const last = rounds.length - 1;
  const shown = Math.min(touched ?? drawnTo, drawnTo);
  const plotWidth = Math.max(width - MARGIN.left - MARGIN.right, 50);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const peak = Math.max(1, ...series.flatMap(s => s.history));
  const step = niceStep(peak) ?? peak;
  const top = Math.ceil(peak / step) * step;
  const x = (i: number) => MARGIN.left + (last ? (i / last) * plotWidth : plotWidth / 2);
  const y = (value: number) => MARGIN.top + plotHeight - (value / top) * plotHeight;
  const labelEvery = Math.max(1, Math.ceil(rounds.length / Math.floor(plotWidth / 34)));

  const pick = (at: number) => setTouched(Math.min(drawnTo, Math.max(0, Math.round(((at - MARGIN.left) / plotWidth) * last))));
  const readout = [...series].sort((a, b) => b.history[shown] - a.history[shown]);

  return (
    <View style={{ gap: 8 }}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Points by round"
        accessibilityValue={{ text: `Round ${rounds[shown].round}: ${readout.map(s => `${s.name} ${s.history[shown]}`).join(', ')}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={event =>
          setTouched(Math.min(drawnTo, Math.max(0, shown + (event.nativeEvent.actionName === 'increment' ? 1 : -1))))}
        onLayout={event => setWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={event => pick(event.nativeEvent.locationX)}
        onResponderMove={event => pick(event.nativeEvent.locationX)}
        style={{ height: HEIGHT }}>
        {width > 0 && (
          // Touches must land on the parent for their position to be measured from its edge.
          <View pointerEvents="none">
            <Svg width={width} height={HEIGHT}>
              {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).map(tick => (
                <G key={tick}>
                  <Line x1={MARGIN.left} x2={MARGIN.left + plotWidth} y1={y(tick)} y2={y(tick)} stroke={tick ? '#2C2C2A' : '#52514E'} />
                  <SvgText x={MARGIN.left - 7} y={y(tick) + 4} textAnchor="end" fontSize={11} fill="#898781">{tick}</SvgText>
                </G>
              ))}
              {rounds.map((round, i) => i % labelEvery === 0 && (
                <SvgText key={round.round} x={x(i)} y={HEIGHT - 8} textAnchor="middle" fontSize={11} fill="#898781">R{round.round}</SvgText>
              ))}
              <Line x1={x(shown)} x2={x(shown)} y1={MARGIN.top} y2={MARGIN.top + plotHeight} stroke="#898781" />
              {series.map(s => (
                <G key={s.id}>
                  <Polyline
                    points={s.history.slice(0, drawnTo + 1).map((value, i) => `${x(i)},${y(value)}`).join(' ')}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <Circle cx={x(shown)} cy={y(s.history[shown])} r={4.5} fill={s.color} stroke={colors.card} strokeWidth={2} />
                </G>
              ))}
            </Svg>
          </View>
        )}
      </View>
      <Text style={styles.round}>Round {rounds[shown].round} · {rounds[shown].name}</Text>
      {readout.map(s => (
        <View key={s.id} style={styles.row}>
          <View style={[styles.key, { backgroundColor: s.color }]} />
          <Text style={styles.name} numberOfLines={1}>{s.name}</Text>
          {detail && <Text style={styles.detail}>{detail(s.id, shown)}</Text>}
          <Text style={styles.points}>{s.history[shown]}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  round: { color: colors.muted, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  key: { width: 14, height: 4, borderRadius: 2 },
  name: { flex: 1, color: colors.text, fontFamily: fonts.bold, fontSize: 17 },
  detail: { color: colors.muted, fontSize: 12 },
  points: { minWidth: 40, textAlign: 'right', color: colors.text, fontFamily: fonts.bold, fontSize: 18, fontVariant: ['tabular-nums'] },
});
